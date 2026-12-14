import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UploadPolicy1792627200003 implements MigrationInterface {
  async up(query: QueryRunner) {
    await query.query(`ALTER TABLE video_uploads
      ADD COLUMN item_id uuid,
      ADD COLUMN mime_type text NOT NULL DEFAULT 'video/mp4',
      ADD CONSTRAINT upload_kind CHECK (
        (item_id IS NULL AND mime_type = 'video/mp4') OR
        (item_id IS NOT NULL AND mime_type IN ('application/pdf','image/png','image/jpeg')))`);
  }
  async down(query: QueryRunner) {
    await query.query(`LOCK TABLE video_uploads IN ACCESS EXCLUSIVE MODE`);
    await query.query(`DO $$ BEGIN IF EXISTS (SELECT FROM video_uploads WHERE item_id IS NOT NULL)
      THEN RAISE EXCEPTION 'Cannot discard document uploads'; END IF; END $$`);
    await query.query('ALTER TABLE video_uploads DROP COLUMN item_id, DROP COLUMN mime_type');
  }
}
