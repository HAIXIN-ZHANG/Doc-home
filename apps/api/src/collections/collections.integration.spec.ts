import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { createDatabaseOptions } from '../database/database-options.js';
import { FileRevisions1792627200005 } from '../database/migrations/1792627200005-file-revisions.js';
import { VideoUpload } from '../videos/video-upload.entity.js';
import { PartReceiver } from '../uploads/part-receiver.js';
import { StorageService } from '../storage/storage.service.js';
import { StorageModule } from '../storage/storage.module.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { UploadWorker } from '../uploads/upload-worker.js';
import { sha256 } from '../videos/video-policy.js';
import { CollectionsController } from './collections.controller.js';
import { CollectionsModule } from './collections.module.js';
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
    // Load the CommonJS throttler after Jest has initialized Nest's ESM modules.
    const { ThrottlerModule } = await import('@nestjs/throttler');
    const { PublicController } = await import('./public.controller.js');
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 180 }]), ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, ignoreEnvVars: true, load: [() => ({
        SESSION_SECRET: randomUUID(), S3_ENDPOINT: endpoint, S3_REGION: 'us-east-1', S3_BUCKET: 'doc-home-soft-delete-test',
        S3_ACCESS_KEY_ID: 'local-test', S3_SECRET_ACCESS_KEY: 'local-test',
      })] }), TypeOrmModule.forRoot(createDatabaseOptions(database)), StorageModule, CollectionsModule],
      controllers: [CollectionsController, PublicController], providers: [UploadsService, UploadWorker, PartReceiver],
    }).compile();
    app = module.createNestApplication({ logger: false });
    db = app.get(DataSource);
    await db.runMigrations();
    await db.query("INSERT INTO projects(id,name,address) VALUES ($1,'Collection test','Test')", [project]);
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    // Tests explicitly advance publication after changing the request state.
    jest.spyOn(app.get(UploadWorker), 'onModuleInit').mockImplementation(() => undefined);
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  });
  afterAll(async () => { await app?.close(); });

  const post = (path: string, body: unknown, method = 'POST') => fetch(origin + path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  it('backfills surviving feedback from the last review event without inventing a version chain', async () => {
    const runner = db.createQueryRunner();
    await runner.connect();
    await runner.startTransaction();
    try {
      const migration = new FileRevisions1792627200005();
      await migration.down(runner);
      const request = randomUUID();
      const item = randomUUID();
      await runner.query(`INSERT INTO collection_requests(id,"projectId",title,"expiresAt",status)
        VALUES ($1,$2,'Legacy',now(),'sent')`, [request, project]);
      await runner.query(`INSERT INTO collection_items
        (id,"requestId",position,title,instructions,"allowedTypes","maxFiles","maxBytes",required,sensitive,status,reason)
        VALUES ($1,$2,0,'Portraits','',ARRAY['image/png'],2,100,true,false,'sent_back','Crop again')`, [item, request]);
      // File 1 was sent back last, even though it was uploaded first.
      for (const n of [1, 2]) {
        const upload = randomUUID();
        const file = randomUUID();
        await runner.query(`INSERT INTO video_uploads
          (id,project_id,name,size_bytes,sha256,state,expires_at,item_id,mime_type)
          VALUES ($1,$2,'test.png',1,repeat('a',64),'READY',now(),$3,'image/png')`, [upload, project, item]);
        await runner.query(`INSERT INTO submissions
          (id,"itemId","uploadId",name,mime,"sizeBytes",sha256,"storageKey",status,"createdAt")
          VALUES ($1,$2,$3,'test.png','image/png',1,repeat('a',64),$4,'replaced',now()+$5::int*interval '1 minute')`,
          [file, item, upload, 'legacy/' + file, n]);
        await runner.query(`INSERT INTO access_events(actor,action,"targetId","requestId",at)
          VALUES ('owner','send_back',$1,$2,now()-$3::int*interval '1 minute')`, [file, request, n]);
      }
      await migration.up(runner);
      expect(await runner.query(`SELECT slot,version,"returnReason" FROM submissions WHERE "itemId"=$1 ORDER BY slot`, [item]))
        .toEqual([{ slot: 1, version: 1, returnReason: 'Crop again' }, { slot: 2, version: 1, returnReason: null }]);
    } finally {
      await runner.rollbackTransaction();
      await runner.release();
    }
  });

  it('keeps two corrections separate, including when an older link to a file is reused', async () => {
    const service = app.get(CollectionsService);
    const { id } = await service.draft(project, { title: 'Portraits', expiresInDays: 1, items: [{
      title: 'Team', instructions: '', allowedTypes: ['application/pdf'], maxFiles: 3,
      maxBytes: 100, required: true, sensitive: false,
    }] });
    await service.send(id);
    const [item] = (await service.detail(id)).items;
    const engine = app.get(UploadsService);
    const bytes = Buffer.from('%PDF-1.4\n%%EOF');
    async function upload(name: string, replacesId?: string) {
      const { uploadId } = await engine.createUpload(project, {
        fileName: name, fileSizeBytes: bytes.length, expectedSha256: sha256(bytes), mimeType: 'application/pdf',
      }, { itemId: item.id, replacesId, rules: item, authorize: () => Promise.resolve() });
      await engine.registerPart(project, uploadId, 0, bytes);
      await engine.completeUpload(project, uploadId);
      await app.get(UploadWorker).tick();
      return db.manager.findOneByOrFail(Submission, { uploadId });
    }
    const original = await upload('first.pdf');
    const other = await upload('second.pdf');
    const approved = await upload('third.pdf');
    await service.review(id, item.id, { action: 'accept', submissionId: approved.id });
    await service.review(id, item.id, { action: 'send_back', submissionId: original.id, reason: 'New crop' });
    const both = await service.review(id, item.id, { action: 'send_back', submissionId: other.id, reason: 'Change background' });
    expect(both.items[0].returns.map(file => file.returnReason)).toEqual(['New crop', 'Change background']);
    await expect(service.download(id, original.id)).rejects.toThrow();
    const fixed = await upload('second-v2.pdf', other.id);
    expect(fixed).toMatchObject({ slot: 2, version: 2 });
    expect((await service.detail(id)).items[0].returns).toMatchObject([{ id: original.id, returnReason: 'New crop' }]);
    expect((await service.list(project)).find(row => row.id === id)).toMatchObject({ awaitingReview: 1, outstanding: 1 });
    const partial = await service.review(id, item.id, { action: 'accept', submissionId: fixed.id });
    expect(partial).toMatchObject({ complete: false, awaitingReview: 0, outstanding: 1 });
    const last = await upload('first-v2.pdf', original.id);
    const done = await service.review(id, item.id, { action: 'accept', submissionId: last.id });
    expect(done.status).toBe('complete');
    expect(done.items[0].files.map(file => file.previousReason)).toEqual(['New crop', 'Change background', null]);
    await expect(db.transaction(manager =>
      new FileRevisions1792627200005().down(manager.queryRunner!),
    )).rejects.toThrow('Cannot discard file review history');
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
    async function submit(replacesId?: string) {
      const { uploadId } = await engine.createUpload(project, {
        fileName: 'report.pdf', fileSizeBytes: bytes.length, expectedSha256: sha256(bytes), mimeType: 'application/pdf',
      }, { itemId: item.id, replacesId, rules: item, authorize: () => Promise.resolve() });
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
    expect((await fetch(origin + path + '/files/' + file.id + '/approved')).status).toBe(404);
    await post(review, { action: 'accept', submissionId: file.id });
    await post(path + '/items/' + second.id + '/review', { action: 'waive' });
    expect(await (await fetch(origin + path)).json()).toMatchObject({ status: 'complete' });
    await post(review, { action: 'send_back', submissionId: file.id, reason: 'Replace the report' });
    expect(await (await fetch(origin + path)).json()).toMatchObject({ status: 'sent' });
    const replacement = await submit(file.id);
    expect(replacement).toMatchObject({ slot: 1, version: 2 });
    expect(await db.manager.findOneByOrFail(Submission, { id: file.id })).toMatchObject({
      supersededBy: replacement.id, returnReason: 'Replace the report',
    });
    expect(await (await post(review, { action: 'accept', submissionId: replacement.id })).json()).toMatchObject({ status: 'complete' });
    expect((await post(path + '/revoke', {})).status).toBe(204);
    expect((await post(path + '/send', {})).status).toBe(410);
    expect(await (await fetch(origin + list)).json()).toContainEqual(expect.objectContaining({
      id, accepted: 1, waived: 1, awaitingReview: 0, outstanding: 0, status: 'revoked',
    }));
  });

  async function fixture() {
    const service = app.get(CollectionsService);
    const { id } = await service.draft(project, { title: 'Riverside House', expiresInDays: 1, items: [{
      title: 'Guide', instructions: '', allowedTypes: ['application/pdf'], maxFiles: 3,
      maxBytes: 256, required: true, sensitive: false,
    }] });
    const link = await service.send(id);
    const base = '/public/' + link.path.slice(3);
    const [item] = (await service.detail(id)).items;
    const endpoint = base + '/items/' + item.id + '/uploads';
    const review = '/requests/' + id + '/items/' + item.id + '/review';
    const bytes = Buffer.from('%PDF-1.4\n%%EOF');
    const create = (replacesId?: string) => post(endpoint, {
      fileName: 'guide.pdf', mimeType: 'application/pdf', fileSizeBytes: bytes.length,
      expectedSha256: sha256(bytes), replacesId,
    });
    async function queue(replacesId?: string) {
      const result = await create(replacesId);
      expect(result.status).toBe(201);
      const { uploadId } = await result.json() as { uploadId: string };
      const engine = app.get(UploadsService);
      await engine.registerPart(project, uploadId, 0, bytes);
      await engine.completeUpload(project, uploadId);
      return uploadId;
    }
    async function submit() {
      const uploadId = await queue();
      await app.get(UploadWorker).tick();
      return db.manager.findOneByOrFail(Submission, { uploadId });
    }
    return { service, id, item, base, endpoint, create, queue, submit, review };
  }

  it.each(['ITEM_CLOSED', 'REQUEST_CLOSED', 'REPLACEMENT_STALE'])(
    'rejects %s on the first publication attempt without a second storage write', async code => {
      const f = await fixture();
      let target: Submission | undefined;
      let sibling: Submission | undefined;
      if (code === 'REPLACEMENT_STALE') {
        target = await f.submit();
        sibling = await f.submit();
        await f.service.review(f.id, f.item.id, { action: 'send_back', submissionId: target.id, reason: 'Include cover' });
      }
      const uploadId = await f.queue(target?.id);
      if (code === 'ITEM_CLOSED') await f.service.review(f.id, f.item.id, { action: 'waive' });
      if (code === 'REQUEST_CLOSED') await f.service.revoke(f.id);
      // Real admission prevents duplicate targets. Simulate a target invalidated by another finalizer.
      if (target && sibling) await db.manager.update(Submission, target.id, { supersededBy: sibling.id });
      const writes = jest.spyOn(app.get(StorageService), 'putObject');
      try {
        await app.get(UploadWorker).tick();
        const session = await db.manager.findOneByOrFail(VideoUpload, { id: uploadId });
        expect(session).toMatchObject({ state: 'FAILED', attempts: 1, errorCode: code, nextAttemptAt: null });
        const status = await app.get(UploadsService).getUploadStatus(project, uploadId);
        expect(status.error).toMatchObject({ code, message: expect.stringMatching(/Refresh|new link/) });
        await app.get(UploadWorker).tick();
        expect(writes).toHaveBeenCalledTimes(1);
        expect(await db.manager.existsBy(Submission, { uploadId })).toBe(false);
      } finally {
        writes.mockRestore();
      }
    });

  it('uses the first completion timestamp even if a retry and publication occur after expiry', async () => {
    const f = await fixture();
    const uploadId = await f.queue();
    const { completedAt } = await db.manager.findOneByOrFail(VideoUpload, { id: uploadId });
    expect(completedAt).toBeInstanceOf(Date);
    // Place the verified boundary in the past without depending on millisecond timing.
    const completion = new Date(Date.now() - 2000);
    await db.manager.update(VideoUpload, uploadId, { completedAt: completion });
    const expiresAt = new Date(completion.getTime() + 1);
    await db.manager.update(CollectionRequest, f.id, { expiresAt });
    const url = origin + f.endpoint + '/' + uploadId;
    expect(await (await fetch(url)).json()).toMatchObject({ state: 'PROCESSING', requestExpired: true });
    expect((await fetch(origin + f.base)).status).toBe(410);
    expect((await fetch(url + '/parts/0', { method: 'PUT' })).status).toBe(410);
    expect((await post(f.endpoint + '/' + uploadId + '/complete', {})).status).toBe(410);
    expect((await fetch(url, { method: 'DELETE' })).status).toBe(410);
    await app.get(UploadsService).completeUpload(project, uploadId);
    await app.get(UploadWorker).tick();
    expect(await db.manager.findOneByOrFail(VideoUpload, { id: uploadId })).toMatchObject({ state: 'READY', completedAt: completion });
    const file = await db.manager.findOneByOrFail(Submission, { uploadId });
    expect((await post(f.review, { action: 'accept', submissionId: file.id })).status).toBe(200);
    expect((await f.service.detail(f.id)).complete).toBe(true);
    expect((await f.create()).status).toBe(410);
    expect(await (await fetch(url)).json()).toMatchObject({ state: 'READY', requestExpired: true });
    await f.service.revoke(f.id);
    expect((await fetch(url)).status).toBe(410);
  });

  it('keeps expired status private to the matching request, item and completed session', async () => {
    const f = await fixture();
    const other = await fixture();
    const foreign = (await other.submit()).uploadId;
    const local = (await f.submit()).uploadId;
    const { uploadId } = await (await f.create()).json() as { uploadId: string };
    const expiresAt = new Date(Date.now() - 1000);
    await db.manager.update(VideoUpload, [foreign, local], { completedAt: new Date(expiresAt.getTime() - 1) });
    await db.manager.update(CollectionRequest, f.id, { expiresAt });
    await app.get(UploadsService).cancelUpload(project, uploadId);
    await app.get(UploadWorker).tick();
    for (const path of [f.endpoint + '/' + uploadId, f.endpoint + '/' + foreign,
      f.base + '/items/' + other.item.id + '/uploads/' + foreign, '/public/invalid/items/' + f.item.id + '/uploads/' + local]) {
      expect((await fetch(origin + path)).status).toBe(410);
    }
    await db.manager.update(CollectionRequest, f.id, { codeHash: 'locked' });
    expect((await fetch(origin + f.endpoint + '/' + local)).status).toBe(410);
  });

  it('does not retry an upload that no longer fits the item rules', async () => {
    const f = await fixture();
    const uploadId = await f.queue();
    await db.query('UPDATE collection_items SET "maxBytes"=1 WHERE id=$1', [f.item.id]);
    await app.get(UploadWorker).tick();
    expect(await db.manager.findOneByOrFail(VideoUpload, { id: uploadId }))
      .toMatchObject({ state: 'FAILED', attempts: 1, errorCode: 'FILE_REJECTED' });
    expect(await (await fetch(origin + f.endpoint + '/' + uploadId)).json()).toMatchObject({
      error: { code: 'FILE_REJECTED', message: 'File validation or processing failed. Choose another file.' },
    });
  });

  it.each([0, 1])('rejects completion %i ms past the expiry boundary', async (delay) => {
    const f = await fixture();
    const uploadId = await f.queue();
    const session = await db.manager.findOneByOrFail(VideoUpload, { id: uploadId });
    const expiresAt = new Date(session.completedAt!.getTime() - delay);
    await db.manager.update(CollectionRequest, f.id, { expiresAt });
    expect((await fetch(origin + f.endpoint + '/' + uploadId)).status).toBe(410);
    await app.get(UploadWorker).tick();
    expect(await db.manager.findOneByOrFail(VideoUpload, { id: uploadId }))
      .toMatchObject({ state: 'FAILED', attempts: 1, errorCode: 'REQUEST_CLOSED' });
  });

  it('reviews existing files after revoke without restoring the link or permitting new uploads', async () => {
    const f = await fixture();
    const file = await f.submit();
    await f.service.revoke(f.id);
    expect((await post(f.review, { action: 'accept', submissionId: file.id })).status).toBe(200);
    expect(await f.service.detail(f.id)).toMatchObject({ status: 'revoked', complete: true });
    expect((await f.create()).status).toBe(404);
    await expect(f.service.send(f.id)).rejects.toThrow();
  });

  it('requires review before waiver and retains a prior approval after waiver', async () => {
    const f = await fixture();
    const file = await f.submit();
    const refused = await post(f.review, { action: 'waive' });
    expect(refused.status).toBe(409);
    expect(await refused.text()).toContain('Review pending files');
    await f.service.review(f.id, f.item.id, { action: 'accept', submissionId: file.id });
    expect((await post(f.review, { action: 'waive' })).status).toBe(200);
    const approved = await fetch(origin + '/requests/' + f.id + '/files/' + file.id + '/approved');
    expect(approved.status).toBe(200);
    expect(await approved.text()).toContain('%PDF-');
  });

  it('projects only the current link’s file metadata and pending return targets', async () => {
    const f = await fixture();
    const other = await fixture();
    const foreign = await other.submit();
    const first = await f.submit();
    const second = await f.submit();
    await f.service.review(f.id, f.item.id, { action: 'send_back', submissionId: first.id, reason: 'New cover' });
    const response = await (await fetch(origin + f.base)).text();
    const data = JSON.parse(response) as { items: { files: unknown[]; returns: unknown[] }[] };
    expect(data.items).toHaveLength(1);
    expect(data.items[0].files).toEqual([{
      slot: 2, version: 1, status: 'received', name: second.name, createdAt: second.createdAt.toISOString(),
    }]);
    expect(data.items[0].returns).toEqual([{
      id: first.id, slot: 1, version: 1, reason: 'New cover', name: first.name, createdAt: first.createdAt.toISOString(),
    }]);
    for (const field of ['storageKey', 'sha256', 'uploadId', 'supersededBy', 'previousReason', second.id,
      second.storageKey, second.sha256, other.item.id, other.id, foreign.id]) expect(response).not.toContain(field);
    expect((await f.create(foreign.id)).status).toBe(409);
  });

  it('admits only one of two concurrent sessions for the same return', async () => {
    const f = await fixture();
    const first = await f.submit();
    await f.service.review(f.id, f.item.id, { action: 'send_back', submissionId: first.id, reason: 'New cover' });
    const responses = await Promise.all([f.create(first.id), f.create(first.id)]);
    expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
    expect(await db.manager.countBy(VideoUpload, { replacesId: first.id })).toBe(1);
  });
});
