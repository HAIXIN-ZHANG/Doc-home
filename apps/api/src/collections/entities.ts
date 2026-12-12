import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { DocumentMime } from '../uploads/policy.js';

@Entity('collection_requests')
export class CollectionRequest {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') projectId!: string;
  @Column('text') title!: string;
  @Column('text', { nullable: true }) tokenHash!: string | null;
  @Column('text', { nullable: true }) codeHash!: string | null;
  @Column('timestamptz') expiresAt!: Date;
  @Column('text') status!: 'draft' | 'sent' | 'complete' | 'closed' | 'revoked';
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}

@Entity('collection_items')
export class CollectionItem {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') requestId!: string;
  @Column('integer') position!: number;
  @Column('text') title!: string;
  @Column('text') instructions!: string;
  @Column('text', { array: true }) allowedTypes!: DocumentMime[];
  @Column('integer') maxFiles!: number;
  @Column('integer') maxBytes!: number;
  @Column('boolean') required!: boolean;
  @Column('boolean') sensitive!: boolean;
  @Column('text') status!: 'pending' | 'uploaded' | 'accepted' | 'sent_back' | 'waived';
  @Column('text', { nullable: true }) reason!: string | null;
}

@Entity('submissions')
export class Submission {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') itemId!: string;
  @Column('uuid') uploadId!: string;
  @Column('integer') slot!: number;
  @Column('integer') version!: number;
  @Column('text', { nullable: true }) returnReason!: string | null;
  @Column('uuid', { nullable: true }) supersededBy!: string | null;
  @Column('text') name!: string;
  @Column('text') mime!: string;
  @Column('integer') sizeBytes!: number;
  @Column('text') sha256!: string;
  @Column('text') storageKey!: string;
  @Column('text') status!: 'received' | 'accepted' | 'replaced';
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @Column('timestamptz', { nullable: true }) acceptedAt!: Date | null;
}

@Entity('access_events')
export class AccessEvent {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('text') actor!: 'owner' | 'uploader' | 'mcp';
  @Column('text') action!: string;
  @Column('uuid') targetId!: string;
  @Column('uuid') requestId!: string;
  @CreateDateColumn({ type: 'timestamptz' }) at!: Date;
}
