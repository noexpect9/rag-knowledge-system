import { Prisma } from '@prisma/client';

/** 判断是否是唯一约束冲突（邮箱、知识库名称等），便于返回 409 而不是 500 */
export function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

/** 判断是否是外键/关联记录缺失（P2025：要更新或删除的记录不存在） */
export function isRecordNotFoundError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  );
}
