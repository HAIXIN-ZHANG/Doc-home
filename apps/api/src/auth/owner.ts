import { Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { IsEmail, IsString, MaxLength } from 'class-validator';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { DataSource } from 'typeorm';
import { matchesPassword } from './password.js';

export const Public = () => SetMetadata('publicRoute', true);
export const cookieName = 'dochome_owner';
export const lifetime = 12 * 60 * 60 * 1000;

export class Login {
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MaxLength(256) password!: string;
}

@Injectable()
export class Sessions {
  constructor(private db: DataSource, private config: ConfigService) {}

  private sign(id: string) {
    return createHmac('sha256', this.config.getOrThrow<string>('SESSION_SECRET')).update(id).digest('base64url');
  }

  async login(input: Login) {
    const valid = await matchesPassword(input.password, this.config.getOrThrow<string>('OWNER_PASSWORD_HASH'));
    if (!valid || input.email.toLowerCase() !== this.config.getOrThrow<string>('OWNER_EMAIL').toLowerCase())
      throw new UnauthorizedException('Invalid email or password');
    const id = randomUUID();
    await this.db.query('DELETE FROM owner_sessions WHERE expires_at <= now()');
    await this.db.query('INSERT INTO owner_sessions VALUES ($1, $2)', [id, new Date(Date.now() + lifetime)]);
    return id + '.' + this.sign(id);
  }

  async requireSession(cookie = '') {
    const value = cookie.split(/;\s*/).find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    const match = value?.match(/^([a-f0-9-]{36})\.([\w-]{43})$/);
    if (!match || !timingSafeEqual(Buffer.from(this.sign(match[1])), Buffer.from(match[2])))
      throw new UnauthorizedException();
    const rows = await this.db.query<{ id: string }[]>('SELECT id FROM owner_sessions WHERE id=$1 AND expires_at > now()', [match[1]]);
    if (!rows.length) throw new UnauthorizedException();
    return rows[0].id;
  }

  async logout(id: string) {
    await this.db.query('DELETE FROM owner_sessions WHERE id=$1', [id]);
  }
}

@Injectable()
export class OwnerGuard implements CanActivate {
  constructor(private reflector: Reflector, private sessions: Sessions) {}
  async canActivate(context: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>('publicRoute', [context.getHandler(), context.getClass()])) return true;
    const req = context.switchToHttp().getRequest<Request>();
    await this.sessions.requireSession(req.headers.cookie);
    return true;
  }
}
