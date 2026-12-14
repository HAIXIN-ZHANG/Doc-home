import { Body, Controller, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { Sessions, Public, Login, cookieName, lifetime } from './owner.js';

@Controller('auth')
export class OwnerController {
  constructor(private sessions: Sessions) {}

  @Public() @UseGuards(ThrottlerGuard) @Post('login') @HttpCode(204)
  async login(@Body() body: Login, @Res({ passthrough: true }) response: Response) {
    response.cookie(cookieName, await this.sessions.login(body), {
      httpOnly: true, sameSite: 'lax', maxAge: lifetime, path: '/',
    });
  }

  @Post('logout') @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.sessions.logout(await this.sessions.requireSession(request.headers.cookie));
    response.clearCookie(cookieName, { path: '/' });
  }
}
