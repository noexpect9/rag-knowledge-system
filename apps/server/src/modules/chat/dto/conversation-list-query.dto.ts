import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { PaginationDefaults, type ConversationListQuery } from '@rag/shared';

export class ConversationListQueryDto implements ConversationListQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PaginationDefaults.MAX_PAGE_SIZE)
  pageSize?: number;
}
