import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Collections1792627200004 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE collection_requests (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "projectId" uuid NOT NULL REFERENCES projects,
        title text NOT NULL, "tokenHash" text UNIQUE, "codeHash" text, "expiresAt" timestamptz NOT NULL,
        status text NOT NULL CHECK(status IN ('draft','sent','complete','closed','revoked')),
        "createdAt" timestamptz NOT NULL DEFAULT now());
      CREATE TABLE collection_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "requestId" uuid NOT NULL REFERENCES collection_requests,
        position integer NOT NULL, title text NOT NULL, instructions text NOT NULL,
        "allowedTypes" text[] NOT NULL CHECK(cardinality("allowedTypes") > 0 AND
          "allowedTypes" <@ ARRAY['application/pdf','image/jpeg','image/png']),
        "maxFiles" integer NOT NULL CHECK("maxFiles" BETWEEN 1 AND 10),
        "maxBytes" integer NOT NULL CHECK("maxBytes" BETWEEN 1 AND 20971520),
        required boolean NOT NULL, sensitive boolean NOT NULL,
        status text NOT NULL CHECK(status IN ('pending','uploaded','accepted','sent_back','waived')),
        reason text, UNIQUE("requestId", position));
      ALTER TABLE video_uploads ADD CONSTRAINT upload_item_fk FOREIGN KEY(item_id) REFERENCES collection_items;
      CREATE TABLE submissions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "itemId" uuid NOT NULL REFERENCES collection_items,
        "uploadId" uuid NOT NULL UNIQUE REFERENCES video_uploads, name text NOT NULL, mime text NOT NULL,
        "sizeBytes" integer NOT NULL CHECK("sizeBytes" BETWEEN 1 AND 20971520), sha256 text NOT NULL,
        "storageKey" text NOT NULL UNIQUE, status text NOT NULL CHECK(status IN ('received','accepted','replaced')),
        "createdAt" timestamptz NOT NULL DEFAULT now(), "acceptedAt" timestamptz);
      CREATE INDEX submission_item ON submissions("itemId");
      CREATE TABLE access_events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor text NOT NULL CHECK(actor IN ('owner','uploader','mcp')),
        action text NOT NULL, "targetId" uuid NOT NULL, "requestId" uuid NOT NULL REFERENCES collection_requests,
        at timestamptz NOT NULL DEFAULT now());
    `);
  }
  async down(q: QueryRunner) {
    await q.query(`LOCK TABLE collection_requests IN ACCESS EXCLUSIVE MODE;
      DO $$ BEGIN IF EXISTS (SELECT FROM collection_requests) THEN RAISE EXCEPTION 'Cannot discard requests'; END IF; END $$;
      ALTER TABLE video_uploads DROP CONSTRAINT upload_item_fk;
      DROP TABLE access_events, submissions, collection_items, collection_requests;`);
  }
}
