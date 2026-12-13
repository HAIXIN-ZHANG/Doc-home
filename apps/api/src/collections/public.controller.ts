import { Body, Controller, Delete, Get, Headers, HttpCode, NotFoundException, Param, ParseIntPipe, ParseUUIDPipe, Post, Put, Req, Res, UnauthorizedException, UseGuards, ConflictException, Header, GoneException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { IsIn, IsInt, IsUUID, ValidateIf, Matches, Max, MaxLength, Min } from 'class-validator';
import { createHmac } from 'node:crypto';
import type { Request, Response } from 'express';
import { DataSource, In, Not } from 'typeorm';
import { Public } from '../auth/owner.js';
import { Project } from '../projects/entities/project.entity.js';
import { documentTypes } from '../uploads/policy.js';
import { PartReceiver } from '../uploads/part-receiver.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { VideoUpload } from '../videos/video-upload.entity.js';
import { CollectionsService } from './collections.service.js';
import { CollectionRequest, CollectionItem, Submission } from './entities.js';
import { assertOpen, hashToken, openReturns, verifyCode } from './rules.js';

class DocumentInput {
  @ValidateIf((_, value) => value !== undefined) @IsUUID() replacesId?: string;
  @MaxLength(255) @Matches(/^(?=.*\S)[^\x00-\x1f\x7f]+$/) fileName!: string;
  @IsInt() @Min(1) @Max(20971520) fileSizeBytes!: number;
  @IsIn(documentTypes) mimeType!: string;
  @Matches(/^[a-f0-9]{64}$/) expectedSha256!: string;
}
class AccessCode { @Matches(/^\d{6}$/) code!: string; }

@Public()
@Controller('public/:token')
@UseGuards(ThrottlerGuard)
@Throttle({ default: { ttl: 60000, limit: 180 } })
export class PublicController {
  constructor(private db: DataSource, private config: ConfigService, private collections: CollectionsService,
    private uploads: UploadsService, private receiver: PartReceiver) {}

  private async lookup(token: string) {
    const request = await this.db.manager.findOneBy(CollectionRequest, { tokenHash: hashToken(token) });
    if (!request) throw new NotFoundException();
    assertOpen(request);
    return request;
  }

  private grant(request: CollectionRequest) {
    return createHmac('sha256', this.config.getOrThrow<string>('SESSION_SECRET'))
      .update('checklist:' + request.tokenHash).digest('base64url');
  }

  private unlocked(request: CollectionRequest, cookie = '') {
    return !request.codeHash || cookie.split(/;\s*/).includes('access_' + request.id + '=' + this.grant(request));
  }

  @Post('unlock') @HttpCode(204)
  @Throttle({ default: { ttl: 60000, limit: 6 } })
  async unlock(@Param('token') token: string, @Body() input: AccessCode,
    @Res({ passthrough: true }) response: Response) {
    const request = await this.lookup(token);
    await verifyCode(request.codeHash, input.code);
    response.cookie('access_' + request.id, this.grant(request), {
      httpOnly: true, sameSite: 'lax', maxAge: 3600000, path: '/',
    });
  }

  @Get() @Header('Cache-Control', 'no-store')
  async checklist(@Param('token') token: string, @Headers('cookie') cookie: string) {
    const request = await this.lookup(token);
    const project = await this.db.manager.findOneByOrFail(Project, { id: request.projectId });
    const header = { owner: this.config.get<string>('OWNER_DISPLAY_NAME') || 'DocHome owner', project: project.name };
    if (!this.unlocked(request, cookie)) return { ...header, locked: true };
    const detail = await this.collections.detail(request.id);
    return { ...header, locked: false, id: request.id, title: detail.title, expiresAt: detail.expiresAt,
      items: detail.items.map(item => ({
        id: item.id, title: item.title, instructions: item.instructions, required: item.required,
        allowedTypes: item.allowedTypes, maxBytes: item.maxBytes, maxFiles: item.maxFiles,
        status: item.status, reason: item.reason, count: item.files.length,
        files: item.files.map(({ slot, version, status, name, createdAt }) =>
          ({ slot, version, status, name, createdAt })),
        returns: item.returns.map(({ id, slot, version, returnReason, name, createdAt }) =>
          ({ id, slot, version, name, createdAt, reason: returnReason })),
      })) };
  }

  private async scope(req: Request, itemId: string, uploadId?: string) {
    const request = await this.lookup(String(req.params.token));
    if (!this.unlocked(request, req.headers.cookie)) throw new UnauthorizedException();
    const item = await this.db.manager.findOneBy(CollectionItem, { id: itemId, requestId: request.id });
    if (!item || (uploadId && !await this.db.manager.existsBy(VideoUpload, { id: uploadId, itemId })))
      throw new NotFoundException();
    return { request, item };
  }

  @Post('items/:item/uploads')
  async create(@Req() req: Request, @Param('item', ParseUUIDPipe) itemId: string, @Body() input: DocumentInput) {
    const { request, item } = await this.scope(req, itemId);
    return this.uploads.createUpload(request.projectId, input, {
      itemId, rules: item, replacesId: input.replacesId,
      authorize: async manager => {
        const current = await this.collections.lock(manager, request.id);
        assertOpen(current);
        if (current.tokenHash !== request.tokenHash) throw new NotFoundException();
        const latest = await manager.findOneByOrFail(CollectionItem, { id: itemId });
        const active = await manager.findBy(VideoUpload, { itemId, state: In(['CREATED','UPLOADING','PROCESSING']) });
        const received = await manager.countBy(Submission, { itemId, status: Not('replaced') });
        const returned = await manager.findBy(Submission, { itemId, status: 'replaced' });
        const pending = openReturns(returned);
        const target = input.replacesId;
        const invalidTarget = target
          ? !pending.some(file => file.id === target) || active.some(session => session.replacesId === target)
          : pending.length > 0;
        if (invalidTarget)
          throw new ConflictException('Refresh the checklist and choose the file to replace.');
        if (['accepted','waived'].includes(latest.status) || active.length + received >= latest.maxFiles)
          throw new ConflictException('File limit reached. Refresh the checklist.');
      },
    });
  }

  @Get('items/:item/uploads/:id') @Header('Cache-Control', 'no-store')
  async status(@Req() req: Request, @Param('item', ParseUUIDPipe) item: string, @Param('id', ParseUUIDPipe) id: string) {
    // Only status may outlive the link. Check the full scope together, including
    // the original completion time, without relaxing lookup() for any writes.
    const now = new Date();
    const request = await this.db.manager.createQueryBuilder(CollectionRequest, 'link')
      .innerJoin(CollectionItem, 'item', 'item.requestId = link.id AND item.id = :item', { item })
      .innerJoin(VideoUpload, 'upload', 'upload.itemId = item.id AND upload.id = :id', { id })
      .where('link.tokenHash = :hash', { hash: hashToken(String(req.params.token)) })
      .andWhere('link.status IN (:...states)', { states: ['sent', 'complete'] })
      .andWhere('(link.expiresAt > :now OR upload.completedAt < link.expiresAt)', { now })
      .getOne();
    if (!request) throw new GoneException('Request is closed or expired');
    const requestExpired = request.expiresAt <= now;
    if (!this.unlocked(request, req.headers.cookie)) {
      if (requestExpired) throw new GoneException('Request is closed or expired');
      throw new UnauthorizedException();
    }
    const status = await this.uploads.getUploadStatus(request.projectId, id);
    return { ...status, requestExpired };
  }

  @Delete('items/:item/uploads/:id')
  async cancel(@Req() req: Request, @Param('item', ParseUUIDPipe) item: string, @Param('id', ParseUUIDPipe) id: string) {
    const { request } = await this.scope(req, item, id);
    return this.uploads.cancelUpload(request.projectId, id);
  }

  @Put('items/:item/uploads/:id/parts/:part')
  async part(@Req() req: Request, @Param('item', ParseUUIDPipe) item: string, @Param('id', ParseUUIDPipe) id: string,
    @Param('part', ParseIntPipe) part: number, @Res({ passthrough: true }) response: Response) {
    const { request } = await this.scope(req, item, id);
    return this.receiver.receive(request.projectId, id, part, req, response);
  }

  @Post('items/:item/uploads/:id/complete') @HttpCode(202)
  async finish(@Req() req: Request, @Param('item', ParseUUIDPipe) item: string, @Param('id', ParseUUIDPipe) id: string) {
    const { request } = await this.scope(req, item, id);
    await this.uploads.completeUpload(request.projectId, id);
    return this.uploads.getUploadStatus(request.projectId, id);
  }
}
