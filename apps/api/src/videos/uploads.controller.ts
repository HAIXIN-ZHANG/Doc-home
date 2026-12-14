import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { CreateUploadDto } from './create-upload.dto.js';
import { UploadsService } from './uploads.service.js';
import { PartReceiver } from '../uploads/part-receiver.js';
@Controller('projects/:projectId/uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService, private receiver: PartReceiver) {}
  @Post()
  async create(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: CreateUploadDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      return await this.uploads.createUpload(projectId, dto);
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === 429)
        response.setHeader('Retry-After', '2');
      throw error;
    }
  }
  @Get(':uploadId')
  status(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('uploadId', ParseUUIDPipe) uploadId: string,
  ) {
    return this.uploads.getUploadStatus(projectId, uploadId);
  }
  @Delete(':uploadId')
  cancel(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('uploadId', ParseUUIDPipe) uploadId: string,
  ) {
    return this.uploads.cancelUpload(projectId, uploadId);
  }
  @Post(':uploadId/complete')
  async complete(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('uploadId', ParseUUIDPipe) uploadId: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const state = await this.uploads.completeUpload(projectId, uploadId);
    const status = await this.uploads.getUploadStatus(projectId, uploadId);
    if (state === 'READY' && !status.assetAvailable)
      throw new HttpException(
        { statusCode: 410, message: 'The published asset was deleted', code: 'ASSET_DELETED' },
        410,
      );
    response.status(state === 'READY' ? 200 : 202);
    return status;
  }
  @Put(':uploadId/parts/:partNumber')
  async part(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('uploadId', ParseUUIDPipe) uploadId: string,
    @Param('partNumber', ParseIntPipe) partNumber: number,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.receiver.receive(projectId, uploadId, partNumber, request, response);
  }
}
