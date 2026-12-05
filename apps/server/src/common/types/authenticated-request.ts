import type { AuthUser } from '@rag/shared';
import type { Request } from 'express';

/** JwtAuthGuard 校验通过后，在请求对象上挂载当前用户 */
export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}
