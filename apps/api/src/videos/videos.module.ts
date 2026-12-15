import { CollectionsModule } from '../collections/collections.module.js';
import { PartReceiver } from '../uploads/part-receiver.js';
import { VideoWorker } from './video-worker.js';
import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module.js';
import { UploadsService } from './uploads.service.js';
import { UploadsController } from './uploads.controller.js';
@Module({
  imports: [StorageModule, CollectionsModule],
  providers: [UploadsService, VideoWorker, PartReceiver],
  controllers: [UploadsController],
  exports: [UploadsService, PartReceiver],
})
export class VideosModule {}
