import { expect, it } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { StorageService } from '../storage/storage.service.js';
import { videoPolicy } from '../videos/publication.js';
import { DOCUMENT_POLICY, documentTypes } from './policy.js';
import { UploadsService } from './uploads.service.js';

it('uses the injected policy only for checklist items', async () => {
  const policy = { allowedTypes: documentTypes };
  const module = await Test.createTestingModule({
    providers: [
      UploadsService,
      { provide: DataSource, useValue: {} },
      { provide: StorageService, useValue: {} },
      { provide: DOCUMENT_POLICY, useValue: policy },
    ],
  }).compile();
  try {
    const uploads = module.get(UploadsService);
    expect(uploads.policyFor('item')).toBe(policy);
    expect(uploads.policyFor(null)).toBe(videoPolicy);
  } finally {
    await module.close();
  }
});
