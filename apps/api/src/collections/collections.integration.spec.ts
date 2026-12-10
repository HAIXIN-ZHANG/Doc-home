import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { createDatabaseOptions } from '../database/database-options.js';
import { StorageModule } from '../storage/storage.module.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { UploadWorker } from '../uploads/upload-worker.js';
import { sha256 } from '../videos/video-policy.js';
import { CollectionsController } from './collections.controller.js';
import { CollectionsService } from './collections.service.js';
import { AccessEvent, CollectionRequest, Submission } from './entities.js';
import { hashToken } from './rules.js';

const database = process.env.PHOTO_INTEGRATION_DATABASE_URL;
const endpoint = process.env.PHOTO_INTEGRATION_S3_ENDPOINT;
const integration = database && endpoint ? describe : describe.skip;

integration('collection API with disposable SQL and storage', () => {
  let app: INestApplication;
  let db: DataSource;
  let origin: string;
  const project = randomUUID();
  beforeAll(async () => {
    if (!database || !endpoint || !new URL(database).pathname.startsWith('/doc_home_soft_delete') ||
      [database, endpoint].some(url => new URL(url).hostname !== '127.0.0.1')) throw new Error('Disposable databases only');
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, ignoreEnvVars: true, load: [() => ({
        S3_ENDPOINT: endpoint, S3_REGION: 'us-east-1', S3_BUCKET: 'doc-home-soft-delete-test',
        S3_ACCESS_KEY_ID: 'local-test', S3_SECRET_ACCESS_KEY: 'local-test',
      })] }), TypeOrmModule.forRoot(createDatabaseOptions(database)), StorageModule],
      controllers: [CollectionsController], providers: [CollectionsService, UploadsService, UploadWorker],
    }).compile();
    app = module.createNestApplication({ logger: false });
    db = app.get(DataSource);
    await db.runMigrations();
    await db.query("INSERT INTO projects(id,name,address) VALUES ($1,'Collection test','Test')", [project]);
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  });
  afterAll(async () => { await app?.close(); });

  const post = (path: string, body: unknown, method = 'POST') => fetch(origin + path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  it('edits, rotates, logs, replaces, accepts, waives and revokes', async () => {
    const input = { title: 'Test request', expiresInDays: 7, items: ['Report', 'Photo'].map(title => ({
      title, allowedTypes: ['application/pdf'], maxFiles: 1, maxBytes: 100, required: true, sensitive: false,
    })) };
    const list = '/projects/' + project + '/requests';
    expect((await post(list, { ...input, items: [{ ...input.items[0], maxFiles: 11 }] })).status).toBe(400);
    const { id } = await (await post(list, input)).json() as { id: string };
    const path = '/requests/' + id;
    expect((await post(list + '/' + id, input, 'PATCH')).status).toBe(200);
    const first = await (await post(path + '/send', { code: '123456' })).json() as { path: string };
    const original = await db.manager.findOneByOrFail(CollectionRequest, { id });
    expect(original.tokenHash).toBe(hashToken(first.path.slice(3)));
    expect(original.codeHash).not.toBe('123456');
    await post(path + '/send', {});
    expect((await db.manager.findOneByOrFail(CollectionRequest, { id })).tokenHash).not.toBe(original.tokenHash);
    expect((await post(list + '/' + id, input, 'PATCH')).status).toBe(409);
    const details = await app.get(CollectionsService).detail(id);
    const [item, second] = details.items;
    const engine = app.get(UploadsService);
    const bytes = Buffer.from('%PDF-1.4\n%%EOF');
    async function submit() {
      const { uploadId } = await engine.createUpload(project, {
        fileName: 'report.pdf', fileSizeBytes: bytes.length, expectedSha256: sha256(bytes), mimeType: 'application/pdf',
      }, { itemId: item.id, rules: item, authorize: () => Promise.resolve() });
      await engine.registerPart(project, uploadId, 0, bytes);
      await engine.completeUpload(project, uploadId);
      await app.get(UploadWorker).tick();
      return db.manager.findOneByOrFail(Submission, { uploadId });
    }
    const file = await submit();
    const response = await fetch(origin + path + '/files/' + file.id);
    expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);
    expect(await db.manager.countBy(AccessEvent, { actor: 'owner', targetId: file.id, action: 'download' })).toBe(1);
    const review = path + '/items/' + item.id + '/review';
    await post(review, { action: 'accept', submissionId: file.id });
    await post(path + '/items/' + second.id + '/review', { action: 'waive' });
    expect(await (await fetch(origin + path)).json()).toMatchObject({ status: 'complete' });
    await post(review, { action: 'send_back', submissionId: file.id, reason: 'Replace the report' });
    expect(await (await fetch(origin + path)).json()).toMatchObject({ status: 'sent' });
    const replacement = await submit();
    expect(await (await post(review, { action: 'accept', submissionId: replacement.id })).json()).toMatchObject({ status: 'complete' });
    expect((await post(path + '/revoke', {})).status).toBe(204);
    expect((await post(path + '/send', {})).status).toBe(410);
    expect(await (await fetch(origin + list)).json()).toMatchObject([{ accepted: 1, waived: 1, awaitingReview: 0, outstanding: 0, status: 'revoked' }]);
  });
});
