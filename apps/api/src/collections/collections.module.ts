import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module.js';
import { DOCUMENT_POLICY } from '../uploads/policy.js';
import { CollectionsService } from './collections.service.js';

@Module({
  imports: [StorageModule],
  providers: [
    CollectionsService,
    {
      provide: DOCUMENT_POLICY,
      inject: [CollectionsService],
      useFactory: (collections: CollectionsService) => collections.documentPolicy,
    },
  ],
  exports: [CollectionsService, DOCUMENT_POLICY],
})
export class CollectionsModule {}
