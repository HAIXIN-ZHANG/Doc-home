import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';
import type { EntityManager } from 'typeorm';
import type { VideoUpload } from '../videos/video-upload.entity.js';
import { InvalidVideo, MAX_VIDEO_BYTES, sha256 } from '../videos/video-policy.js';

export const DOCUMENT_POLICY = Symbol('DOCUMENT_POLICY');
export const documentTypes = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export type DocumentMime = typeof documentTypes[number];
export interface UploadRules {
  allowedTypes: readonly string[];
  maxBytes: number;
}

const rejectionMessages = {
  FILE_REJECTED: 'File validation or processing failed. Choose another file.',
  ITEM_CLOSED: 'This item no longer accepts files. Refresh the checklist.',
  REQUEST_CLOSED: 'This request is closed. Ask the sender for a new link.',
  REPLACEMENT_STALE: 'This file has already changed. Refresh the checklist before replacing it.',
};

export class PublicationRejected extends Error {
  constructor(readonly code: keyof typeof rejectionMessages) {
    super(rejectionMessages[code]);
  }
}

export function documentError(code: string) {
  return Object.hasOwn(rejectionMessages, code)
    ? rejectionMessages[code as keyof typeof rejectionMessages]
    : rejectionMessages.FILE_REJECTED;
}

export type Publication = {
  upload: VideoUpload;
  storageKey: string;
  sizeBytes: number;
  digest: string;
};

export interface UploadPolicy extends UploadRules {
  prepare(bytes: Buffer, mime: string): Promise<Buffer>;
  published(manager: EntityManager, id: string): Promise<boolean>;
  publish(manager: EntityManager, file: Publication): Promise<void>;
}

export function checkRules(rules: UploadRules, type: string, size: number) {
  if (!rules.allowedTypes.includes(type)) throw new BadRequestException('File type is not allowed');
  if (!Number.isSafeInteger(size) || size < 1 || size > Math.min(rules.maxBytes, MAX_VIDEO_BYTES))
    throw new BadRequestException('File size is outside the allowed range');
}

export async function prepareDocument(bytes: Buffer, mime: string) {
  if (mime === 'application/pdf') {
    if (!bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) ||
        !bytes.subarray(-1024).includes(Buffer.from('%%EOF')))
      throw new InvalidVideo('Invalid PDF structure');
    return bytes;
  }
  const jpeg = mime === 'image/jpeg' && bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
  const png = mime === 'image/png' && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  if (!jpeg && !png) throw new InvalidVideo('Invalid image signature');
  try {
    // Decode and re-encode after orientation so EXIF and location tags are stripped.
    const image = sharp(bytes, { limitInputPixels: 40_000_000 }).rotate().timeout({ seconds: 5 });
    return await (png ? image.png() : image.jpeg()).toBuffer();
  } catch {
    throw new InvalidVideo('Image could not be decoded');
  }
}

export async function assemble(upload: Pick<VideoUpload, 'sizeBytes' | 'sha256' | 'mimeType'>,
  chunks: Buffer[], policy: UploadPolicy) {
  const bytes = Buffer.concat(chunks);
  if (bytes.length !== upload.sizeBytes || sha256(bytes) !== upload.sha256)
    throw new InvalidVideo('File checksum mismatch');
  checkRules(policy, upload.mimeType, bytes.length);
  const output = await policy.prepare(bytes, upload.mimeType);
  if (output.length > policy.maxBytes) throw new InvalidVideo('Processed file exceeds the size limit');
  return output;
}
