import type { MigrationInterface, QueryRunner } from 'typeorm';

export class OwnerSessions1792627200002 implements MigrationInterface {
  async up(query: QueryRunner) {
    await query.query('CREATE TABLE owner_sessions (id uuid PRIMARY KEY, expires_at timestamptz NOT NULL)');
  }
  async down(query: QueryRunner) {
    await query.query('DROP TABLE owner_sessions');
  }
}
