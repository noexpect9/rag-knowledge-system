import type { PaginationQuery } from './api';

/** 知识库对外结构，时间统一为 ISO 8601 字符串 */
export interface KnowledgeBase {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

/** POST /knowledge-bases */
export interface CreateKnowledgeBaseRequest {
  name: string;
  description?: string;
}

/** PATCH /knowledge-bases/:id，至少提交一个字段 */
export interface UpdateKnowledgeBaseRequest {
  name?: string;
  description?: string;
}

/** GET /knowledge-bases 查询参数 */
export interface KnowledgeBaseListQuery extends PaginationQuery {
  /** 按名称或描述模糊搜索 */
  keyword?: string;
}

export const KnowledgeBaseLimits = {
  NAME_MAX: 100,
  DESCRIPTION_MAX: 1000,
} as const;
