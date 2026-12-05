import type { UserSummary } from './user';

/** 认证 Cookie 名称，后端写入、Next.js Proxy 只做登录态乐观检查 */
export const AUTH_COOKIE_NAME = 'rag_access_token';

/** POST /auth/login 请求体 */
export interface LoginRequest {
  email: string;
  password: string;
}

/** POST /auth/login 响应 */
export interface LoginResponse {
  user: UserSummary;
  /** 同时写入 HttpOnly Cookie，前端无需保存到 localStorage */
  accessToken: string;
  /** Token 有效期（秒），便于前端提示 */
  expiresIn: number;
}

/** GET /auth/me 响应，与登录响应中的 user 结构一致 */
export type AuthUser = UserSummary;

/** POST /auth/logout 响应 */
export interface LogoutResponse {
  success: boolean;
}
