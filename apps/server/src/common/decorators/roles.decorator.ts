import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@rag/shared';

export const ROLES_KEY = 'roles';

/** 标记接口所需角色，配合全局 RolesGuard 使用 */
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
