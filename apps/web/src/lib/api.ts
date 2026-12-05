import type { ApiResponse } from '@rag/shared';

/** 后端 API 根地址，浏览器可见，仅用于非敏感配置 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api/v1';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: number,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** 登录态失效，调用方通常需要跳转登录页 */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

/**
 * 统一请求封装：解析后端 { code, message, data } 结构，
 * code 非 0 或 HTTP 非 2xx 时抛出 ApiError，交由调用方展示。
 * 认证信息存放在 HttpOnly Cookie 中，因此每个请求都必须携带 credentials。
 */
export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (
    init?.body !== undefined &&
    !(init.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });

  const raw = await response.text();
  let body: ApiResponse<T> | null = null;
  if (raw) {
    try {
      body = JSON.parse(raw) as ApiResponse<T>;
    } catch {
      throw new ApiError(
        `响应解析失败（HTTP ${response.status}）`,
        -1,
        response.status,
      );
    }
  }

  if (!response.ok || !body || body.code !== 0) {
    throw new ApiError(
      body?.message || `请求失败（HTTP ${response.status}）`,
      body?.code ?? -1,
      response.status,
    );
  }

  return body.data as T;
}

export const apiGet = <T>(path: string, init?: RequestInit): Promise<T> =>
  apiRequest<T>(path, { ...init, method: 'GET' });

export const apiPost = <T>(path: string, body?: unknown): Promise<T> =>
  apiRequest<T>(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export const apiPostForm = <T>(path: string, body: FormData): Promise<T> =>
  apiRequest<T>(path, { method: 'POST', body });

export const apiPatch = <T>(path: string, body: unknown): Promise<T> =>
  apiRequest<T>(path, { method: 'PATCH', body: JSON.stringify(body) });

export const apiDelete = <T>(path: string): Promise<T> =>
  apiRequest<T>(path, { method: 'DELETE' });
