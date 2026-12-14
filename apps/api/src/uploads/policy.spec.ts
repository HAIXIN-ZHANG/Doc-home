import { describe, expect, it } from '@jest/globals';
import sharp from 'sharp';
import { sha256 } from '../videos/video-policy.js';
import { assemble, checkRules, documentTypes, prepareDocument } from './policy.js';

describe('document policy', () => {
  it('verifies multipart PDF identity before publication', async () => {
    const bytes = Buffer.from('%PDF-1.7\nfictional\n%%EOF');
    const source = { sha256: sha256(bytes), sizeBytes: bytes.length, mimeType: 'application/pdf' };
    const policy = { allowedTypes: documentTypes, maxBytes: bytes.length, prepare: prepareDocument,
      published: () => Promise.resolve(false), publish: () => Promise.resolve() };
    await expect(assemble(source, [bytes.subarray(0, 8), bytes.subarray(8)], policy)).resolves.toEqual(bytes);
    await expect(assemble(source, [Buffer.alloc(bytes.length)], policy)).rejects.toThrow('checksum');
  });
  it.each(['%PDF-1.7', 'bad%%EOF', '%PDF-%%EOF' + ' '.repeat(1024)])('rejects malformed PDF', async text => {
    await expect(prepareDocument(Buffer.from(text), 'application/pdf')).rejects.toThrow();
  });
  it.each(['jpeg', 'png'] as const)('strips metadata and rejects forged %s', async format => {
    const bytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#ffffff' } })
      .toFormat(format).withMetadata().toBuffer();
    expect((await sharp(bytes).metadata()).exif).toBeDefined();
    const result = await prepareDocument(bytes, 'image/' + format);
    expect((await sharp(result).metadata()).exif).toBeUndefined();
    await expect(prepareDocument(bytes.subarray(0, 8), 'image/' + format)).rejects.toThrow();
    await expect(prepareDocument(Buffer.alloc(8), 'image/' + format)).rejects.toThrow();
  });
  it('enforces the item limit and accepted types', () => {
    const rules = { allowedTypes: ['image/png'], maxBytes: 10 };
    expect(() => checkRules(rules, 'image/jpeg', 1)).toThrow();
    for (const size of [0, 11, 1.2]) expect(() => checkRules(rules, 'image/png', size)).toThrow();
    expect(() => checkRules(rules, 'image/png', 10)).not.toThrow();
  });
});
