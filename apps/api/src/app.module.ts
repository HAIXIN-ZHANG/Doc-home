import { defaultThrottle } from './http/client-ip.js';
import { PublicController } from './collections/public.controller.js';
import { CollectionsController } from './collections/collections.controller.js';
import { CollectionsModule } from './collections/collections.module.js';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { OwnerController } from './auth/owner.controller.js';
import { OwnerGuard, Sessions } from './auth/owner.js';
import { VideosModule } from './videos/videos.module.js';
import { AssetsModule } from './assets/assets.module.js';
import { AssetsController } from './assets/assets.controller.js';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { validateEnvironment } from './config/environment.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthService } from './health/health.service.js';
import { PhotosModule } from './photos/photos.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { StorageModule } from './storage/storage.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env', validate: validateEnvironment }),
    ThrottlerModule.forRoot([defaultThrottle]),
    DatabaseModule,
    ProjectsModule,
    PhotosModule,
    AssetsModule,
    StorageModule,
    CollectionsModule,
    VideosModule,
  ],
  controllers: [AppController, AssetsController, OwnerController, CollectionsController, PublicController],
  providers: [HealthService, Sessions, { provide: APP_GUARD, useClass: OwnerGuard }],
})
export class AppModule {}
