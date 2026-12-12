import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { createDatabaseOptions } from '../database/database-options.js';
import { FileRevisions1792627200005 } from '../database/migrations/1792627200005-file-revisions.js';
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
    await expect(db.undoLastMigration()).rejects.toThrow('Cannot discard file review history');
    expect(done.items[0].files.map(file => file.id)).toEqual([last.id, fixed.id, approved.id]);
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
});
