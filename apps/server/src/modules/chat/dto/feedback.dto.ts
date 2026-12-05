import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class FeedbackDto {
  @IsUUID('4', { message: 'messageId 格式不正确' })
  messageId!: string;

  @IsInt()
  @IsIn([1, -1], { message: 'rating 只能是 1 或 -1' })
  rating!: 1 | -1;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(500, { message: '反馈原因不能超过 500 个字符' })
  reason?: string;
}
