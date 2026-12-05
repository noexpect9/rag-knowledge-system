import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  DocumentStatus,
  PaginationDefaults,
  type DocumentListQuery,
} from '@rag/shared';

export class DocumentListQueryDto implements DocumentListQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page 必须是整数' })
  @Min(1, { message: 'page 最小为 1' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'pageSize 必须是整数' })
  @Min(1, { message: 'pageSize 最小为 1' })
  @Max(PaginationDefaults.MAX_PAGE_SIZE, {
    message: `pageSize 最大为 ${PaginationDefaults.MAX_PAGE_SIZE}`,
  })
  pageSize?: number;

  @IsOptional()
  @IsString({ message: 'keyword 必须是字符串' })
  @MaxLength(100, { message: 'keyword 长度不能超过 100 个字符' })
  keyword?: string;

  @IsOptional()
  @IsIn(Object.values(DocumentStatus), { message: 'status 不合法' })
  status?: DocumentStatus;
}
