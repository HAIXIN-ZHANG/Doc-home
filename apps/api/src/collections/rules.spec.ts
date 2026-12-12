import { describe, expect, it } from '@jest/globals';
import { hashPassword } from '../auth/password.js';
import { CollectionItem, CollectionRequest, Submission } from './entities.js';
import { assertOpen, hashToken, issueLink, progress, review, verifyCode } from './rules.js';

describe('collection rules', () => {
  it('issues a fresh 256-bit link with only its digest for storage', () => {
    const { token, hash } = issueLink();
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
    expect(hashToken(token)).toBe(hash);
    expect(issueLink().hash).not.toBe(hash);
  });
  it('checks a six-digit code including leading zeros', async () => {
    const hash = await hashPassword('001234');
    await expect(verifyCode(hash, '001234')).resolves.toBeUndefined();
    await expect(verifyCode(hash, '111111')).rejects.toThrow();
    await expect(verifyCode(hash)).rejects.toThrow();
    await expect(verifyCode(null)).resolves.toBeUndefined();
  });
  it.each(['closed', 'draft', 'revoked'])('blocks %s links', status => {
    expect(() => assertOpen(Object.assign(new CollectionRequest(), { status, expiresAt: new Date(Date.now()+60000) }))).toThrow();
  });
  it('blocks expired links', () => {
    expect(() => assertOpen(Object.assign(new CollectionRequest(), { status: 'sent', expiresAt: new Date(0) }))).toThrow();
  });
  it('counts required uploads, optional returns, reviews and waivers separately', () => {
    expect(progress([
      { required: true, status: 'pending' }, { required: false, status: 'pending' },
      { required: false, status: 'sent_back' }, { required: true, status: 'uploaded' },
      { required: true, status: 'waived' }, { required: true, status: 'accepted' },
    ])).toEqual({ total: 6, accepted: 1, waived: 1, awaitingReview: 1, outstanding: 2, complete: false });
  });
  it('retains both decisions when two submissions need different corrections', () => {
    const item = Object.assign(new CollectionItem(), { status: 'uploaded', required: true });
    const files = ['a','b'].map(id => Object.assign(new Submission(), { id, status: 'received' }));
    review(item, files, { action: 'send_back', submissionId: 'a', reason: 'Uncrop the portrait' });
    review(item, files, { action: 'send_back', submissionId: 'b', reason: 'Use a light background' });
    expect(files).toMatchObject([{ returnReason: 'Uncrop the portrait' }, { returnReason: 'Use a light background' }]);
    expect(progress([item]).complete).toBe(false);
  });

  it('keeps two required portraits distinct and an optional review visible after coverage', () => {
    const first = { required: true, status: 'accepted' } as const;
    expect(progress([first, { required: true, status: 'pending' }])).toMatchObject({ complete: false, outstanding: 1 });
    expect(progress([first, { required: false, status: 'uploaded' }])).toMatchObject({ complete: true, awaitingReview: 1 });
  });

  it('requires review of each active file and reopens on a return', () => {
    const item = Object.assign(new CollectionItem(), { status: 'uploaded', required: true });
    const files = ['a','b'].map(id => Object.assign(new Submission(), { id, status: 'received' }));
    review(item, files, { action: 'accept', submissionId: 'a' });
    expect(progress([item]).complete).toBe(false);
    review(item, files, { action: 'accept', submissionId: 'b' });
    expect(progress([item]).complete).toBe(true);
    expect(() => review(item, files, { action: 'send_back', submissionId: 'b' })).toThrow();
    review(item, files, { action: 'send_back', submissionId: 'b', reason: 'Unreadable' });
    expect(item.reason).toBe('Unreadable');
    expect(progress([item]).complete).toBe(false);
    expect(() => review(item, files, { action: 'accept', submissionId: 'b' })).toThrow();
    review(item, files, { action: 'waive' });
    expect(progress([item, { required: false, status: 'pending' }]).complete).toBe(true);
    expect(() => review(item, files, { action: 'waive' })).toThrow();
  });
});
