import type { NestExpressApplication } from '@nestjs/platform-express';

// The local rewrite preserves supplied headers. Only a trusted ingress may set them.
export function configureClientIp(app: NestExpressApplication) {
  app.set('trust proxy', 'loopback');
}

export const defaultThrottle = { ttl: 60_000, limit: 8 };
