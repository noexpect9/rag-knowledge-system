import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '@rag/shared';
import type { AuthenticatedRequest } from '../types/authenticated-request';

/**
 * 从请求上下文读取 JwtAuthGuard 注入的当前用户。
 * 用法：@CurrentUser() user: AuthUser 或 @CurrentUser('id') userId: string
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) return undefined;
    return data ? user[data] : user;
  },
);
