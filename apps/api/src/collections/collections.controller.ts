import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Res, StreamableFile } from '@nestjs/common';
import type { Response } from 'express';
import { CollectionsService } from './collections.service.js';
import { RequestInput, ReviewInput, SendInput } from './request.dto.js';

@Controller()
export class CollectionsController {
  constructor(private collections: CollectionsService) {}

  @Get('projects/:projectId/requests')
  list(@Param('projectId', ParseUUIDPipe) project: string) {
    return this.collections.list(project);
  }

  @Post('projects/:projectId/requests')
  create(@Param('projectId', ParseUUIDPipe) project: string, @Body() input: RequestInput) {
    return this.collections.draft(project, input);
  }

  @Patch('projects/:projectId/requests/:id')
  edit(@Param('projectId', ParseUUIDPipe) project: string, @Param('id', ParseUUIDPipe) id: string,
    @Body() input: RequestInput) {
    return this.collections.draft(project, input, id);
  }

  @Get('requests/:id')
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.collections.detail(id);
  }

  @Post('requests/:id/send')
  send(@Param('id', ParseUUIDPipe) id: string, @Body() input: SendInput,
    @Res({ passthrough: true }) response: Response) {
    response.setHeader('Cache-Control', 'no-store');
    return this.collections.send(id, input.code);
  }

  @Post('requests/:id/revoke') @HttpCode(204)
  revoke(@Param('id', ParseUUIDPipe) id: string) {
    return this.collections.revoke(id);
  }

  @Post('requests/:id/items/:item/review') @HttpCode(200)
  review(@Param('id', ParseUUIDPipe) id: string, @Param('item', ParseUUIDPipe) item: string,
    @Body() input: ReviewInput) {
    return this.collections.review(id, item, input);
  }

  @Get('requests/:id/files/:file/approved')
  async approved(@Param('id', ParseUUIDPipe) id: string, @Param('file', ParseUUIDPipe) file: string,
    @Res({ passthrough: true }) response: Response) {
    return this.serve(id, file, response, true);
  }

  @Get('requests/:id/files/:file')
  async download(@Param('id', ParseUUIDPipe) id: string, @Param('file', ParseUUIDPipe) file: string,
    @Res({ passthrough: true }) response: Response) {
    return this.serve(id, file, response, false);
  }

  private async serve(id: string, file: string, response: Response, approved: boolean) {
    const { bytes, name, mime } = await this.collections.download(id, file, approved);
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "sandbox");
    return new StreamableFile(bytes, { type: mime, length: bytes.length,
      disposition: (approved ? 'attachment' : 'inline') + "; filename*=UTF-8''" + encodeURIComponent(name) });
  }
}
