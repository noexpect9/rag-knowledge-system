import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { LoginResponse, UserSummary } from '@rag/shared';
import { toUserSummary } from '../common/mappers/user.mapper';
import type { JwtPayload } from '../common/types/jwt-payload';
import { verifyPassword } from '../common/utils/password';
import { PrismaService } from '../prisma/prisma.service';
import type { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * 登录：邮箱不存在与密码错误返回同一条提示，避免账号枚举。
   * 密码使用 bcrypt 校验，数据库中只保存哈希。
   */
  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    const accessToken = await this.jwtService.signAsync(payload);
    const expiresIn =
      this.configService.get<number>('app.jwt.expiresInSeconds') ??
      7 * 24 * 60 * 60;

    return {
      user: toUserSummary(user),
      accessToken,
      expiresIn,
    };
  }

  /** GET /auth/me 直接复用守卫已查询出的用户，避免重复查库 */
  getProfile(user: UserSummary): UserSummary {
    return user;
  }
}
