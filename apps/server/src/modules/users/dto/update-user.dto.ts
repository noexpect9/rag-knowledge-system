import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '@rag/shared';

/** 管理员更新用户，字段均可选，但至少提交一个 */
export class UpdateUserDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: '姓名必须是字符串' })
  @MinLength(1, { message: '姓名不能为空' })
  @MaxLength(50, { message: '姓名长度不能超过 50 个字符' })
  name?: string;

  @IsOptional()
  @IsString({ message: '密码必须是字符串' })
  @MinLength(8, { message: '密码长度不能少于 8 个字符' })
  @MaxLength(72, { message: '密码长度不能超过 72 个字符' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: '密码必须同时包含字母和数字',
  })
  password?: string;

  @IsOptional()
  @IsEnum(UserRole, { message: '角色只能是 USER 或 ADMIN' })
  role?: UserRole;
}
