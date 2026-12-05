import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('app.jwt.secret'),
        signOptions: {
          expiresIn:
            configService.get<number>('app.jwt.expiresInSeconds') ??
            7 * 24 * 60 * 60,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  // 导出 JwtModule，供全局 JwtAuthGuard 注入 JwtService
  exports: [JwtModule, AuthService],
})
export class AuthModule {}
