import { HttpException, Injectable } from '@nestjs/common';
import type { Request, Response } from 'express';
import { CHUNK_BYTES, MAX_RECEIVING_PARTS, PART_RECEIVE_TIMEOUT_MS } from '../videos/video-policy.js';
import { UploadsService } from './uploads.service.js';

@Injectable()
export class PartReceiver {
  private activePartRequests = 0;
  constructor(private readonly uploads: UploadsService) {}

  async receive(projectId: string, uploadId: string, partNumber: number, request: Request, response: Response) {
    if (this.activePartRequests >= MAX_RECEIVING_PARTS) {
      response.setHeader('Retry-After', '2');
      throw new HttpException('Part receiving capacity is busy', 429);
    }
    if (request.headers['content-type']?.split(';')[0].trim() !== 'application/octet-stream')
      throw new HttpException('Use application/octet-stream', 415);
    this.activePartRequests++;
    const chunks: Buffer[] = [];
    let receivedBytes = 0;
    // A hard receive deadline bounds stalled requests as well as byte buffering.
    const timer = setTimeout(() => request.destroy(), PART_RECEIVE_TIMEOUT_MS);
    try {
      await this.uploads.getUploadStatus(projectId, uploadId);
      for await (const chunk of request as AsyncIterable<Buffer>) {
        receivedBytes += chunk.length;
        if (receivedBytes > CHUNK_BYTES) throw new HttpException('Part exceeds 5 MiB', 413);
        chunks.push(chunk);
      }
      const result = await this.uploads.registerPart(
        projectId,
        uploadId,
        partNumber,
        Buffer.concat(chunks, receivedBytes),
      );
      response.status(result.created ? 201 : 200);
      return { partNumber, confirmed: true };
    } finally {
      clearTimeout(timer);
      this.activePartRequests--;
    }
  }
}
