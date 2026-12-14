import { assemble, PublicationRejected } from './policy.js';
import type { Publication } from './policy.js';

import { Injectable, Logger } from '@nestjs/common';
import type { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { StorageService } from '../storage/storage.service.js';
import { UploadPart } from '../videos/upload-part.entity.js';
import { UploadsService } from './uploads.service.js';
import {
  InvalidVideo,
  sha256,
  MAX_PROCESSING_ATTEMPTS,
  PROCESSING_ATTEMPT_TIMEOUT_MS,
  PROCESSING_RETRY_DELAY_MS,
  UPLOAD_SCAN_INTERVAL_MS,
} from '../videos/video-policy.js';
import { VideoUpload } from '../videos/video-upload.entity.js';

@Injectable()
export class UploadWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(UploadWorker.name);
  private scanTimer?: ReturnType<typeof setInterval>;
  private activeScan?: Promise<void>;
  private isStopping = false;

  constructor(
    private readonly database: DataSource,
    private readonly uploads: UploadsService,
    private readonly storage: StorageService,
  ) {}

  onModuleInit(): void {
    this.scanTimer = setInterval(() => {
      void this.tick();
    }, UPLOAD_SCAN_INTERVAL_MS);
    this.scanTimer.unref();
    void this.tick();
  }

  async onModuleDestroy(): Promise<void> {
    this.isStopping = true;
    clearInterval(this.scanTimer);
    await this.activeScan;
  }

  async tick(): Promise<void> {
    if (this.isStopping || this.activeScan) return;
    this.activeScan = this.scan().catch(() => {
      this.logger.warn({ event: 'video_worker_scan_failed' });
    });
    try {
      await this.activeScan;
    } finally {
      this.activeScan = undefined;
    }
  }

  private async scan(): Promise<void> {
    await this.uploads.expirePendingUploads();
    await this.processNextUpload();
    try {
      await this.uploads.cleanupTemporaryParts();
    } catch {
      this.logger.warn({ event: 'temporary_part_cleanup_will_retry' });
    }
  }

  private async processNextUpload(): Promise<void> {
    const queuedUploads = await this.database.getRepository(VideoUpload).find({
      where: { state: 'PROCESSING' },
      order: { createdAt: 'ASC' },
    });
    for (const upload of queuedUploads) {
      // A lost COMMIT acknowledgement must be reconciled before claiming another attempt.
      const policy = this.uploads.policyFor(upload.itemId);
      const publishedFile = await policy.published(this.database.manager, upload.id);
      if (publishedFile) {
        await this.database
          .getRepository(VideoUpload)
          .update({ id: upload.id, state: 'PROCESSING' }, { state: 'READY', errorCode: null });
        continue;
      }
      if (upload.nextAttemptAt && upload.nextAttemptAt.getTime() > Date.now()) continue;
      if (upload.attemptDeadline && upload.attemptDeadline.getTime() > Date.now()) continue;
      if (upload.attempts >= MAX_PROCESSING_ATTEMPTS) {
        await this.database
          .getRepository(VideoUpload)
          .update(
            { id: upload.id, state: 'PROCESSING' },
            { state: 'FAILED', errorCode: 'PROCESSING_FAILED' },
          );
        continue;
      }
      const attempt = await this.claimAttempt(upload);
      if (attempt) await this.finalize(attempt);
      return; // One bounded merge at a time in this single-instance deployment.
    }
  }

  private async claimAttempt(upload: VideoUpload): Promise<VideoUpload | null> {
    return this.database.transaction(async (manager) => {
      const current = await this.uploads.lockUpload(manager, upload.projectId, upload.id);
      if (current.state !== 'PROCESSING' || current.attempts !== upload.attempts) return null;
      current.attempts++;
      current.attemptStartedAt = new Date();
      current.attemptDeadline = new Date(Date.now() + PROCESSING_ATTEMPT_TIMEOUT_MS);
      current.nextAttemptAt = null;
      return manager.save(current);
    });
  }

  private async assembleUpload(upload: VideoUpload, signal: AbortSignal): Promise<Buffer> {
    const parts = await this.database
      .getRepository(UploadPart)
      .find({ where: { uploadId: upload.id }, order: { partNumber: 'ASC' } });
    const chunks: Buffer[] = [];
    for (const part of parts) {
      signal.throwIfAborted();
      const bytes = await this.storage.readObjectBuffer(part.storageKey, part.sizeBytes, signal);
      if (!bytes || bytes.length !== part.sizeBytes || sha256(bytes) !== part.sha256)
        throw new InvalidVideo('Part checksum mismatch');
      chunks.push(bytes);
    }
    return assemble(upload, chunks, this.uploads.policyFor(upload.itemId));
  }

  private async publishAsset(file: Publication): Promise<void> {
    const { upload } = file;
    let prepared = false;
    try {
      await this.database.transaction(async (manager) => {
        const current = await this.uploads.lockUpload(manager, upload.projectId, upload.id);
        if (
          current.state !== 'PROCESSING' ||
          current.attempts !== upload.attempts ||
          !current.attemptDeadline ||
          current.attemptDeadline.getTime() <= Date.now()
        )
          return;
        const policy = this.uploads.policyFor(upload.itemId);
        if (!(await policy.published(manager, upload.id))) await policy.publish(manager, file);
        current.state = 'READY';
        current.errorCode = null;
        await manager.save(current);
        // TypeORM calls COMMIT only after the callback succeeds. A thrown
        // callback cannot have committed, even if rollback itself fails.
        prepared = true;
      });
    } catch (error) {
      if (!prepared) throw error;
      // The commit reply may be lost. Keep the bytes and reconcile on the next scan.
      this.logger.warn({ uploadId: upload.id, event: 'publication_requires_reconciliation' });
    }
  }

  private async recordAttemptFailure(upload: VideoUpload, error: unknown): Promise<void> {
    await this.database.transaction(async (manager) => {
      const current = await this.uploads.lockUpload(manager, upload.projectId, upload.id);
      if (current.state !== 'PROCESSING' || current.attempts !== upload.attempts) return;
      if (error instanceof PublicationRejected) {
        current.state = 'FAILED';
        current.errorCode = error.code;
        current.attemptDeadline = null;
        current.nextAttemptAt = null;
      } else if (error instanceof InvalidVideo || current.attempts >= MAX_PROCESSING_ATTEMPTS) {
        current.state = 'FAILED';
        current.errorCode = error instanceof InvalidVideo ? 'INVALID_VIDEO' : 'PROCESSING_FAILED';
      } else {
        current.attemptDeadline = null;
        current.nextAttemptAt = new Date(Date.now() + PROCESSING_RETRY_DELAY_MS);
      }
      await manager.save(current);
    });
  }

  private async finalize(upload: VideoUpload): Promise<void> {
    if (!upload.attemptDeadline) throw new Error('Processing attempt has no deadline');
    const signal = AbortSignal.timeout(Math.max(1, upload.attemptDeadline.getTime() - Date.now()));
    try {
      const bytes = await this.assembleUpload(upload, signal);
      signal.throwIfAborted();
      // Session identity fixes the content, so retries can safely reuse this final key.
      const storageKey = upload.itemId
        ? `submissions/${upload.itemId}/${upload.id}`
        : `projects/${upload.projectId}/videos/${upload.id}.mp4`;
      await this.storage.putObject(storageKey, bytes, upload.mimeType, signal);
      signal.throwIfAborted();
      await this.publishAsset({ upload, storageKey, sizeBytes: bytes.length, digest: sha256(bytes) });
    } catch (error) {
      await this.recordAttemptFailure(upload, error);
    }
  }
}
