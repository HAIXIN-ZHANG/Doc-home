import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsArray, IsBoolean, IsObject, IsIn, IsInt, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateIf, ValidateNested } from 'class-validator';
import { documentTypes } from '../uploads/policy.js';
import type { DocumentMime } from '../uploads/policy.js';

export class ItemInput {
  @IsString() @Matches(/\S/) @MaxLength(160) title!: string;
  @IsString() @MaxLength(2000) instructions = '';
  @IsArray() @ArrayNotEmpty() @ArrayUnique() @IsIn(documentTypes, { each: true }) allowedTypes!: DocumentMime[];
  @IsInt() @Min(1) @Max(10) maxFiles!: number;
  @IsInt() @Min(1) @Max(20971520) maxBytes!: number;
  @IsBoolean() required!: boolean;
  @IsBoolean() sensitive!: boolean;
}

export class RequestInput {
  @IsString() @Matches(/\S/) @MaxLength(160) title!: string;
  @IsInt() @Min(1) @Max(365) expiresInDays!: number;
  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(50) @IsObject({ each: true }) @ValidateNested({ each: true }) @Type(() => ItemInput)
  items!: ItemInput[];
}

export class SendInput {
  @ValidateIf((_, value) => value !== undefined) @Matches(/^\d{6}$/) code?: string;
}

export class ReviewInput {
  @IsIn(['accept', 'send_back', 'waive']) action!: 'accept' | 'send_back' | 'waive';
  @ValidateIf((body: ReviewInput) => body.action !== 'waive') @IsUUID() submissionId?: string;
  @ValidateIf((body: ReviewInput) => body.action === 'send_back') @IsString() @Matches(/\S/) @MaxLength(1000) reason?: string;
}
