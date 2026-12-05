import type { User } from '@prisma/client';
import type { UserSummary } from '@rag/shared';

/** Prisma User -> 对外用户结构，确保绝不返回 passwordHash */
export function toUserSummary(user: User): UserSummary {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}
