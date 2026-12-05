import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { KnowledgeBaseLimits } from '@rag/shared';

export class UpdateKnowledgeBaseDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: '知识库名称必须是字符串' })
  @MinLength(1, { message: '知识库名称不能为空' })
  @MaxLength(KnowledgeBaseLimits.NAME_MAX, {
    message: `知识库名称不能超过 ${KnowledgeBaseLimits.NAME_MAX} 个字符`,
  })
  name?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: '知识库描述必须是字符串' })
  @MaxLength(KnowledgeBaseLimits.DESCRIPTION_MAX, {
    message: `知识库描述不能超过 ${KnowledgeBaseLimits.DESCRIPTION_MAX} 个字符`,
  })
  description?: string;
}
