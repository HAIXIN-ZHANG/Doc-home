import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UploadCompletion1792627200006 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query('ALTER TABLE video_uploads ADD COLUMN completed_at timestamptz');
    // Legacy sessions have no exact completion timestamp. Use the earliest provable
    // upper bound for queued work, never the start of an unfinished upload.
    await q.query(`UPDATE video_uploads SET completed_at = COALESCE(attempt_started_at, statement_timestamp())
      WHERE state = 'PROCESSING'`);
  }

  async down(q: QueryRunner) {
    await q.query(`LOCK TABLE video_uploads IN ACCESS EXCLUSIVE MODE;
      DO $$ BEGIN IF EXISTS (SELECT FROM video_uploads WHERE state = 'PROCESSING' AND item_id IS NOT NULL)
        THEN RAISE EXCEPTION 'Drain queued document uploads before rollback'; END IF; END $$;
      ALTER TABLE video_uploads DROP COLUMN completed_at;`);
  }
}
