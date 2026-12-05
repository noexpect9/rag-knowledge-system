import type { CookieOptions } from 'express';

/** 不依赖 cookie-parser，直接解析 Cookie 请求头，避免为了读取一个字段引入中间件 */
export function parseCookieHeader(
  header: string | undefined,
): Record<string, string> {
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(value);
    } catch {
      result[key] = value;
    }
  }
  return result;
}

/**
 * 认证 Cookie 配置：
 * - HttpOnly：前端 JS 无法读取，降低 XSS 窃取 Token 的风险；
 * - SameSite=Lax：阻止跨站 POST 携带 Cookie（基础 CSRF 防护）；
 * - Secure：仅 HTTPS 下发送，生产环境自动开启。
 */
export function buildAuthCookieOptions(
  maxAgeSeconds: number,
  secure: boolean,
): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: maxAgeSeconds * 1000,
  };
}

/** 登出时清理 Cookie 使用与写入时一致的 path/secure/sameSite */
export function buildClearAuthCookieOptions(secure: boolean): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', secure, path: '/' };
}
