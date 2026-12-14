import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In, Not } from 'typeorm';
import { hashPassword } from '../auth/password.js';
import { Project } from '../projects/entities/project.entity.js';
import { StorageService } from '../storage/storage.service.js';
import { checkRules, documentTypes, prepareDocument, PublicationRejected } from '../uploads/policy.js';
import type { Publication } from '../uploads/policy.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { AccessEvent, CollectionItem, CollectionRequest, Submission } from './entities.js';
import type { RequestInput, ReviewInput } from './request.dto.js';
import { assertOpen, issueLink, openReturns, progress, review, revision } from './rules.js';

@Injectable()
export class CollectionsService {
  constructor(private db: DataSource, private storage: StorageService, uploads: UploadsService) {
    uploads.documentPolicy = {
      maxBytes: 20 * 1024 * 1024, allowedTypes: documentTypes, prepare: prepareDocument,
      published: (manager, uploadId) => manager.existsBy(Submission, { uploadId }),
      publish: (manager, file) => this.publish(manager, file),
    };
  }

  async lock(manager: EntityManager, id: string) {
    const request = await manager.findOne(CollectionRequest, { where: { id }, lock: { mode: 'pessimistic_write' } });
    if (!request) throw new NotFoundException('Request not found');
    return request;
  }

  async draft(projectId: string, input: RequestInput, requestId?: string) {
    return this.db.transaction(async manager => {
      if (!(await manager.existsBy(Project, { id: projectId }))) throw new NotFoundException();
      const request = requestId ? await this.lock(manager, requestId)
        : manager.create(CollectionRequest, { projectId, status: 'draft' });
      if (request.projectId !== projectId) throw new NotFoundException();
      if (request.status !== 'draft') throw new ConflictException('Only drafts can be edited');
      request.title = input.title.trim();
      request.expiresAt = new Date(Date.now() + input.expiresInDays * 86400000);
      await manager.save(request);
      if (requestId) await manager.delete(CollectionItem, { requestId });
      await manager.save(CollectionItem, input.items.map((item, position) =>
        manager.create(CollectionItem, { ...item, title: item.title.trim(), requestId: request.id, position, status: 'pending' })));
      return { id: request.id };
    });
  }

  async send(id: string, code?: string) {
    const link = issueLink();
    const codeHash = code ? await hashPassword(code) : null;
    return this.db.transaction(async manager => {
      const request = await this.lock(manager, id);
      if (request.status !== 'draft') assertOpen(request);
      if (request.expiresAt.getTime() <= Date.now()) throw new ConflictException('Update the expiry first');
      request.tokenHash = link.hash;
      request.codeHash = codeHash;
      const items = await manager.findBy(CollectionItem, { requestId: id });
      request.status = progress(items).complete ? 'complete' : 'sent';
      await manager.save(request);
      await manager.insert(AccessEvent, { actor: 'owner', action: 'send', targetId: id, requestId: id });
      return { path: '/r/' + link.token };
    });
  }

  async revoke(id: string) {
    await this.db.transaction(async manager => {
      const request = await this.lock(manager, id);
      request.status = 'revoked';
      request.tokenHash = null;
      request.codeHash = null;
      await manager.save(request);
      await manager.insert(AccessEvent, { actor: 'owner', action: 'revoke', targetId: id, requestId: id });
    });
  }

  async list(projectId: string) {
    const requests = await this.db.manager.find(CollectionRequest, { where: { projectId }, order: { createdAt: 'DESC' } });
    const items = await this.db.manager.findBy(CollectionItem, { requestId: In(requests.map(row => row.id)) });
    const mixed = await this.db.manager.find(Submission, {
      where: { itemId: In(items.filter(item => item.status === 'sent_back').map(item => item.id)), status: 'received' },
      select: ['itemId'],
    });
    const pending = new Set(mixed.map(file => file.itemId));
    return requests.map(({ id, title, status, expiresAt }) => ({
      id, title, status, expiresAt, ...this.summary(items.filter(item => item.requestId === id), pending),
    }));
  }

  private summary(items: CollectionItem[], pending: Set<string>) {
    // A single item can require action from both the reviewer and the client.
    const mixed = items.filter(item => item.status === 'sent_back' && pending.has(item.id)).length;
    const optionalPending = items.filter(item => !item.required && item.status === 'pending').length;
    return { ...progress(items, mixed), optionalPending };
  }

  async detail(id: string) {
    const manager = this.db.manager;
    const request = await manager.findOneBy(CollectionRequest, { id });
    if (!request) throw new NotFoundException();
    const items = await manager.find(CollectionItem, { where: { requestId: id }, order: { position: 'ASC' } });
    const files = await manager.find(Submission, {
      where: { itemId: In(items.map(item => item.id)) },
      select: ['id', 'itemId', 'name', 'mime', 'sizeBytes', 'status', 'acceptedAt', 'createdAt', 'slot', 'version', 'returnReason', 'supersededBy'],
      order: { slot: 'ASC', version: 'ASC' },
    });
    const pending = new Set(files.filter(file => file.status === 'received').map(file => file.itemId));
    return { id, projectId: request.projectId, title: request.title, status: request.status,
      expiresAt: request.expiresAt, hasCode: !!request.codeHash, ...this.summary(items, pending),
      items: items.map(item => {
        const history = files.filter(file => file.itemId === item.id);
        const feedback = new Map(history.filter(file => file.supersededBy)
          .map(file => [file.supersededBy, file.returnReason]));
        const active = history.filter(file => file.status !== 'replaced')
          .map(file => ({ ...file, previousReason: feedback.get(file.id) ?? null }));
        return { ...item, files: active, returns: item.status === 'sent_back' ? openReturns(history) : [] };
      }) };
  }

  async review(requestId: string, itemId: string, input: ReviewInput) {
    await this.db.transaction(async manager => {
      const request = await this.lock(manager, requestId);
      if (request.status === 'draft') throw new ConflictException('Send the request before reviewing files.');
      const item = await manager.findOneBy(CollectionItem, { id: itemId, requestId });
      if (!item) throw new NotFoundException();
      const files = await manager.findBy(Submission, { itemId, status: Not('replaced') });
      const changed = review(item, files, input);
      if (changed) await manager.save(changed);
      await manager.save(item);
      const items = await manager.findBy(CollectionItem, { requestId });
      // A review changes coverage but never reopens a revoked or closed request.
      if (request.status === 'sent' || request.status === 'complete') {
        request.status = progress(items).complete ? 'complete' : 'sent';
        await manager.save(request);
      }
      await manager.insert(AccessEvent, { actor: 'owner', action: input.action, targetId: changed?.id ?? itemId, requestId });
    });
    return this.detail(requestId);
  }

  async download(requestId: string, id: string, approvedOnly = false) {
    const file = await this.db.manager.findOneBy(Submission, {
      id, status: approvedOnly ? 'accepted' : Not('replaced'),
    });
    if (!file || !await this.db.manager.existsBy(CollectionItem, {
      id: file.itemId, requestId,
    }))
      throw new NotFoundException();
    await this.db.manager.insert(AccessEvent, { actor: 'owner', action: 'download', targetId: id, requestId });
    const bytes = await this.storage.readObjectBuffer(file.storageKey, file.sizeBytes);
    if (!bytes) throw new NotFoundException();
    return { bytes, name: file.name, mime: file.mime };
  }

  private async publish(manager: EntityManager, { upload, storageKey, sizeBytes, digest }: Publication) {
    const itemId = upload.itemId!;
    const parent = await manager.findOneByOrFail(CollectionItem, { id: itemId });
    // Serialize owner review and competing finalizers on the same request.
    const request = await this.lock(manager, parent.requestId);
    if (!['sent', 'complete'].includes(request.status) || !upload.completedAt ||
        upload.completedAt.getTime() >= request.expiresAt.getTime())
      throw new PublicationRejected('REQUEST_CLOSED');
    const item = await manager.findOneByOrFail(CollectionItem, { id: itemId });
    const history = await manager.findBy(Submission, { itemId });
    const count = history.filter(file => file.status !== 'replaced').length;
    const outstanding = openReturns(history);
    // A session started before a return must never silently replace an unrelated file.
    const { slot, version, previous } = revision(history, upload.replacesId);
    if (upload.projectId !== request.projectId || count + outstanding.length - Number(!!previous) >= item.maxFiles ||
        ['accepted', 'waived'].includes(item.status)) throw new PublicationRejected('ITEM_CLOSED');
    try {
      checkRules(item, upload.mimeType, upload.sizeBytes);
      checkRules(item, upload.mimeType, sizeBytes);
    } catch (error) {
      // Re-encoded images can exceed an item's byte cap. Retrying cannot change that.
      if (error instanceof BadRequestException) throw new PublicationRejected('FILE_REJECTED');
      throw error;
    }
    const file = await manager.save(manager.create(Submission, {
      itemId, slot, version, uploadId: upload.id, name: upload.name, mime: upload.mimeType, sizeBytes,
      sha256: digest, storageKey, status: 'received',
    }));
    if (previous) {
      previous.supersededBy = file.id;
      await manager.save(previous);
    }
    const remaining = openReturns(history);
    item.status = remaining.length ? 'sent_back' : 'uploaded';
    item.reason = remaining[0]?.returnReason ?? null;
    await manager.save(item);
    const items = await manager.findBy(CollectionItem, { requestId: request.id });
    request.status = progress(items).complete ? 'complete' : 'sent';
    await manager.save(request);
    await manager.insert(AccessEvent, { actor: 'uploader', action: 'upload', targetId: file.id, requestId: request.id });
  }
}
