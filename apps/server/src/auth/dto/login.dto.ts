import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: '请输入正确的邮箱地址' })
  @MaxLength(254, { message: '邮箱长度不能超过 254 个字符' })
  email!: string;

  @IsString({ message: '密码不能为空' })
  @MinLength(1, { message: '密码不能为空' })
  @MaxLength(72, { message: '密码长度不能超过 72 个字符' })
  password!: string;
}
