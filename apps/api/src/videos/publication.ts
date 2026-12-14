import { randomUUID } from 'node:crypto';
import { Asset } from '../assets/asset.entity.js';
import { FileDetail } from '../assets/file-detail.entity.js';
import type { UploadPolicy } from '../uploads/policy.js';
import { MAX_VIDEO_BYTES, validateMp4 } from './video-policy.js';

export const videoPolicy: UploadPolicy = {
  allowedTypes: ['video/mp4'],
  maxBytes: MAX_VIDEO_BYTES,
  prepare(bytes) {
    validateMp4(bytes);
    return Promise.resolve(bytes);
  },
  published: (manager, uploadId) => manager.existsBy(FileDetail, { uploadId }),
  async publish(manager, { upload, storageKey, sizeBytes }) {
    const assetId = randomUUID();
    await manager.save(Asset, manager.create(Asset, {
      id: assetId, projectId: upload.projectId, type: 'video', name: upload.name,
    }));
    await manager.save(FileDetail, manager.create(FileDetail, {
      assetId, storageKey, mimeType: 'video/mp4', sizeBytes, uploadId: upload.id,
    }));
  },
};
