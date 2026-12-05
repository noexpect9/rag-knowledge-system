import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AUTH_COOKIE_NAME,
  type AuthUser,
  type LoginResponse,
  type LogoutResponse,
} from '@rag/shared';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import {
  buildAuthCookieOptions,
  buildClearAuthCookieOptions,
} from '../common/utils/cookies';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * POST /api/v1/auth/login
   * 成功后同时返回 Token 与写入 HttpOnly Cookie，前端无需保存 Token。
   */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponse> {
    const result = await this.authService.login(dto);
    response.cookie(
      AUTH_COOKIE_NAME,
      result.accessToken,
      buildAuthCookieOptions(result.expiresIn, this.isSecureCookie()),
    );
    return result;
  }

  /**
   * POST /api/v1/auth/logout
   * 即使 Token 已过期也允许调用，用于清理浏览器 Cookie。
   */
  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) response: Response): LogoutResponse {
    response.clearCookie(
      AUTH_COOKIE_NAME,
      buildClearAuthCookieOptions(this.isSecureCookie()),
    );
    return { success: true };
  }

  /** GET /api/v1/auth/me，返回当前登录用户（不含密码哈希） */
  @Get('me')
  me(@CurrentUser() user: AuthUser): AuthUser {
    return this.authService.getProfile(user);
  }

  private isSecureCookie(): boolean {
    return this.configService.get<string>('app.nodeEnv') === 'production';
  }
}
