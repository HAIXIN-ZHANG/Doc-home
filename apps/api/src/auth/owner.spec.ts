import { describe, expect, it, jest } from '@jest/globals';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { ExecutionContext } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { OwnerGuard, Sessions } from './owner.js';
import { hashPassword } from './password.js';

async function setup() {
  const input = { email: 'owner@example.org', password: 'fictional' };
  const config = new ConfigService({
    OWNER_EMAIL: input.email, OWNER_PASSWORD_HASH: await hashPassword(input.password),
    SESSION_SECRET: 'test-only'.repeat(5),
  });
  const query = jest.fn<(sql: string, args?: unknown[]) => Promise<unknown[]>>().mockResolvedValue([]);
  const sessions = new Sessions({ query } as unknown as DataSource, config);
  return { input, sessions, query };
}

describe('owner sessions', () => {
  it('rejects a wrong password before writing a session', async () => {
    const { input, sessions, query } = await setup();
    await expect(sessions.login({ ...input, password: 'incorrect' })).rejects.toThrow(UnauthorizedException);
    expect(query).not.toHaveBeenCalled();
  });
  it('rejects an expired session even with a valid signature', async () => {
    const { input, sessions, query } = await setup();
    const cookie = 'dochome_owner=' + await sessions.login(input);
    await expect(sessions.requireSession(cookie)).rejects.toThrow(UnauthorizedException);
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining('expires_at > now()'), expect.any(Array));
  });
  it('deletes the active session on logout', async () => {
    const { input, sessions, query } = await setup();
    const cookie = 'dochome_owner=' + await sessions.login(input);
    query.mockResolvedValueOnce([{ id: 'active' }]);
    await sessions.logout(await sessions.requireSession(cookie));
    expect(query).toHaveBeenLastCalledWith('DELETE FROM owner_sessions WHERE id=$1', ['active']);
    await expect(sessions.requireSession(cookie)).rejects.toThrow(UnauthorizedException);
  });
  it('returns 401 for a protected route without a cookie', async () => {
    const { sessions } = await setup();
    const context = {
      getHandler: () => Sessions, getClass: () => OwnerGuard,
      switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
    } as unknown as ExecutionContext;
    await expect(new OwnerGuard(new Reflector(), sessions).canActivate(context)).rejects.toMatchObject({ status: 401 });
  });
});
