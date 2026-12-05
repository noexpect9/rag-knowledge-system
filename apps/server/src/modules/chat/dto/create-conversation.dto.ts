import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateConversationDto {
  @IsOptional()
  @IsUUID('4', { message: 'knowledgeBaseId 格式不正确' })
  knowledgeBaseId?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1, { message: '标题不能为空' })
  @MaxLength(100, { message: '标题不能超过 100 个字符' })
  title?: string;
}
