import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class ChatRequestDto {
  @IsOptional()
  @IsUUID('4', { message: 'conversationId 格式不正确' })
  conversationId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'knowledgeBaseId 格式不正确' })
  knowledgeBaseId?: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: '问题不能为空' })
  @MinLength(1, { message: '问题不能为空' })
  @MaxLength(2000, { message: '问题不能超过 2000 个字符' })
  question!: string;

  @IsOptional()
  @IsInt({ message: 'topK 必须是整数' })
  @Min(1)
  @Max(10)
  topK?: number;
}
