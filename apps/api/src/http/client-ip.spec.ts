import { describe, expect, it } from '@jest/globals';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { NextFunction, Request, Response } from 'express';
import { DataSource } from 'typeorm';
import { Sessions } from '../auth/owner.js';
import { CollectionsService } from '../collections/collections.service.js';
import { PartReceiver } from '../uploads/part-receiver.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { configureClientIp, defaultThrottle } from './client-ip.js';

async function start(peer: string) {
  // Nest's ESM imports must finish before Jest loads the CommonJS throttler.
  const { ThrottlerModule } = await import('@nestjs/throttler');
  const { OwnerController } = await import('../auth/owner.controller.js');
  const { PublicController } = await import('../collections/public.controller.js');
  const module = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([defaultThrottle])],
    controllers: [OwnerController, PublicController],
    providers: [
      { provide: Sessions, useValue: { login: () => { throw new UnauthorizedException(); } } },
      { provide: DataSource, useValue: { manager: { findOneBy: () => null } } },
      ...[ConfigService, CollectionsService, UploadsService, PartReceiver].map(provide => ({ provide, useValue: {} })),
    ],
  }).compile();
  const app = module.createNestApplication<NestExpressApplication>({ logger: false });
  configureClientIp(app);
  // Simulate only the TCP peer. Express resolves req.ip and Nest applies real route limits.
  app.use((req: Request, _res: Response, next: NextFunction) => {
    Object.defineProperty(req.socket, 'remoteAddress', { configurable: true, value: peer });
    next();
  });
  await app.listen(0, '127.0.0.1');
  return app;
}

describe.each([
  { method: 'POST', path: '/auth/login', limit: 8, normal: 401 },
  { method: 'POST', path: '/public/sample/unlock', limit: 6, normal: 404 },
  { method: 'GET', path: '/public/sample', limit: 180, normal: 404 },
])('$method $path', ({ method, path, limit, normal }) => {
  it.each([
    { peer: '127.0.0.1', separate: true },
    { peer: '203.0.113.8', separate: false },
  ])('counts forwarded clients correctly from $peer', async ({ peer, separate }) => {
    const app = await start(peer);
    try {
      const url = (await app.getUrl()) + path;
      async function send(ip: string) {
        const res = await fetch(url, { method, headers: { 'X-Forwarded-For': ip } });
        await res.arrayBuffer();
        return res.status;
      }
      for (let i = 0; i < limit; i++) expect(await send('192.0.2.1')).toBe(normal);
      expect(await send('192.0.2.1')).toBe(429);
      expect(await send('192.0.2.2')).toBe(separate ? normal : 429);
    } finally {
      await app.close();
    }
  });
});
