import type { MigrationInterface, QueryRunner } from 'typeorm';

export class FileRevisions1792627200005 implements MigrationInterface {
  async up(q: QueryRunner) {
    // Older rows have no reliable predecessor. Keep their identities distinct.
    await q.query(`
      ALTER TABLE submissions
        ADD COLUMN slot integer,
        ADD COLUMN version integer NOT NULL DEFAULT 1 CHECK (version > 0),
        ADD COLUMN "returnReason" text,
        ADD COLUMN "supersededBy" uuid UNIQUE REFERENCES submissions;
      WITH numbered AS (
        SELECT id, row_number() OVER (PARTITION BY "itemId" ORDER BY "createdAt", id) AS n
        FROM submissions
      )
      UPDATE submissions s SET slot = numbered.n FROM numbered WHERE s.id = numbered.id;
      ALTER TABLE submissions ALTER COLUMN slot SET NOT NULL,
        ADD UNIQUE ("itemId", slot, version);
      ALTER TABLE video_uploads ADD COLUMN replaces_id uuid REFERENCES submissions;
      CREATE UNIQUE INDEX one_pending_replacement ON video_uploads(replaces_id)
        WHERE replaces_id IS NOT NULL AND state IN ('CREATED','UPLOADING','PROCESSING');
    `);
    // Only the last recorded reason survives on a legacy item. Never invent lost feedback.
    await q.query(`
      WITH latest AS (
        SELECT DISTINCT ON (s."itemId") s.id, i.reason
        FROM submissions s JOIN collection_items i ON i.id = s."itemId"
        LEFT JOIN access_events e ON e."targetId" = s.id AND e.action = 'send_back'
        WHERE i.status = 'sent_back' AND s.status = 'replaced'
        ORDER BY s."itemId", e.at DESC NULLS LAST, s."createdAt" DESC, s.id
      )
      UPDATE submissions s SET "returnReason" = latest.reason FROM latest WHERE s.id = latest.id;
    `);
  }
  async down(q: QueryRunner) {
    await q.query(`
      LOCK TABLE video_uploads, submissions IN ACCESS EXCLUSIVE MODE;
      DO $$ BEGIN IF EXISTS (SELECT FROM submissions WHERE "returnReason" IS NOT NULL)
        OR EXISTS (SELECT FROM video_uploads WHERE replaces_id IS NOT NULL)
        THEN RAISE EXCEPTION 'Cannot discard file review history'; END IF; END $$;
      ALTER TABLE video_uploads DROP COLUMN replaces_id;
      ALTER TABLE submissions DROP COLUMN "supersededBy", DROP COLUMN "returnReason",
        DROP COLUMN slot, DROP COLUMN version;
    `);
  }
}
