import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { ApiResponse } from '@rag/shared';
import { ApiCode } from '@rag/shared';
import { Observable, map } from 'rxjs';

/**
 * 统一成功响应结构：{ code, message, data }
 * Controller 只需返回业务数据，由本拦截器负责包装。
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((data) => {
        // 已经是统一结构时不再重复包装
        if (isApiResponse(data)) {
          return data as ApiResponse<T>;
        }
        // 本拦截器只负责 2xx 成功路径，异常由 AllExceptionsFilter 处理
        return {
          code: ApiCode.SUCCESS,
          message: 'ok',
          data: data ?? null,
        } satisfies ApiResponse<T>;
      }),
    );
  }
}

function isApiResponse(value: unknown): value is ApiResponse<unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.code === 'number' &&
    typeof candidate.message === 'string' &&
    'data' in candidate
  );
}
