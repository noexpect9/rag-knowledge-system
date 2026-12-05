import type { UserRole } from '@rag/shared';

/** 写入 JWT 的最小声明，避免把敏感信息放进 Token */
export interface JwtPayload {
  /** 用户 ID */
  sub: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}
