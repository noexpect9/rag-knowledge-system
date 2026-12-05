import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiResponse } from '@rag/shared';
import { ApiCode } from '@rag/shared';
import type { Request, Response } from 'express';

/** 把 HTTP 状态码映射到业务状态码，前后端约定一致 */
const STATUS_TO_CODE: Record<number, number> = {
  [HttpStatus.BAD_REQUEST]: ApiCode.BAD_REQUEST,
  [HttpStatus.UNAUTHORIZED]: ApiCode.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ApiCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ApiCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ApiCode.CONFLICT,
  [HttpStatus.PAYLOAD_TOO_LARGE]: ApiCode.PAYLOAD_TOO_LARGE,
};

/**
 * 全局异常过滤器：保证任何异常都返回 { code, message, data: null }，
 * 并保留合理的 HTTP 状态码。
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: number = ApiCode.INTERNAL_ERROR;
    let message = '服务器内部错误，请稍后重试';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      code = STATUS_TO_CODE[status] ?? ApiCode.INTERNAL_ERROR;
      message = extractMessage(exception);
    } else {
      // 非 HttpException 说明是未预期错误，记录堆栈便于排查
      this.logger.error(
        `未处理异常 ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ApiResponse<null> = { code, message, data: null };
    response.status(status).json(body);
  }
}

/** ValidationPipe 抛出的 message 可能是字符串数组，这里统一成单条文本 */
function extractMessage(exception: HttpException): string {
  const payload = exception.getResponse();
  if (typeof payload === 'string') return payload;
  if (typeof payload === 'object' && payload !== null) {
    const raw = (payload as Record<string, unknown>).message;
    if (Array.isArray(raw)) return raw.join('；');
    if (typeof raw === 'string') return raw;
  }
  return exception.message;
}
