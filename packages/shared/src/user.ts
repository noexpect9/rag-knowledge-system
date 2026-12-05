import type { PaginationQuery } from './api';

/** 用户角色常量，前后端共用，值必须与 Prisma 的 UserRole 枚举保持一致 */
export const UserRole = {
  USER: 'USER',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

/** 用户对外信息，任何情况下都不得包含 passwordHash */
export interface UserSummary {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  /** ISO 8601 时间字符串 */
  createdAt: string;
}

/** POST /users（仅管理员） */
export interface CreateUserRequest {
  email: string;
  password: string;
  name: string;
  role?: UserRole;
}

/** PATCH /users/:id（仅管理员），字段均可选 */
export interface UpdateUserRequest {
  name?: string;
  password?: string;
  role?: UserRole;
}

/** GET /users 查询参数 */
export interface UserListQuery extends PaginationQuery {
  /** 按邮箱或姓名模糊搜索 */
  keyword?: string;
}

/** 角色中文名，前端展示用 */
export const UserRoleLabel: Record<UserRole, string> = {
  USER: '普通用户',
  ADMIN: '管理员',
};
