import { BadRequestException, ConflictException, GoneException, UnauthorizedException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PublicationRejected } from '../uploads/policy.js';
import { matchesPassword } from '../auth/password.js';
import { sha256 } from '../videos/video-policy.js';
import type { CollectionItem, CollectionRequest, Submission } from './entities.js';
import type { ReviewInput } from './request.dto.js';

export const hashToken = (token: string) => sha256(Buffer.from(token));
export function issueLink() {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashToken(token) };
}

export function assertOpen(request: CollectionRequest) {
  if (!['sent', 'complete'].includes(request.status) || request.expiresAt.getTime() <= Date.now())
    throw new GoneException('Request is closed or expired');
}

export async function verifyCode(hash: string | null, code?: string) {
  if (hash && (!code || !/^\d{6}$/.test(code) || !(await matchesPassword(code, hash))))
    throw new UnauthorizedException('Enter a valid access code');
}

export function progress(items: Pick<CollectionItem, 'status' | 'required'>[], mixedReviews = 0) {
  const accepted = items.filter(item => item.status === 'accepted').length;
  const complete = items.every(item => item.status !== 'sent_back' &&
    (!item.required || item.status === 'accepted' || item.status === 'waived'));
  const waived = items.filter(item => item.status === 'waived').length;
  const awaitingReview = mixedReviews + items.filter(item => item.status === 'uploaded').length;
  const outstanding = items.filter(item => item.status === 'sent_back' ||
    (item.required && item.status === 'pending')).length;
  return { accepted, waived, awaitingReview, outstanding, total: items.length, complete };
}

export function openReturns(files: Submission[]) {
  return files.filter(file => file.status === 'replaced' && file.returnReason && !file.supersededBy);
}

export function revision(files: Submission[], replacesId?: string | null) {
  if (!replacesId) {
    return { slot: files.reduce((max, file) => Math.max(max, file.slot), 0) + 1, version: 1 };
  }
  const previous = openReturns(files).find(file => file.id === replacesId);
  if (!previous) throw new PublicationRejected('REPLACEMENT_STALE');
  return { slot: previous.slot, version: previous.version + 1, previous };
}

export function review(item: CollectionItem, files: Submission[], input: ReviewInput) {
  if (item.status === 'waived') throw new ConflictException('Item has been waived');
  if (input.action === 'waive') {
    if (files.some(file => file.status === 'received'))
      throw new ConflictException('Review pending files before waiving this item.');
    item.status = 'waived';
    item.reason = null;
    return;
  }
  const file = files.find(entry => entry.id === input.submissionId && entry.status !== 'replaced');
  if (!file) throw new ConflictException('Choose an active submission');
  if (input.action === 'send_back') {
    if (!input.reason?.trim()) throw new BadRequestException('Explain what needs to change');
    file.status = 'replaced';
    file.returnReason = input.reason.trim();
    item.status = 'sent_back';
    item.reason = file.returnReason;
    return file;
  }
  if (file.status !== 'received') throw new ConflictException('File already reviewed');
  file.status = 'accepted';
  file.acceptedAt = new Date();
  if (item.status !== 'sent_back' && !files.some(entry => entry.status === 'received'))
    item.status = 'accepted';
  return file;
}
