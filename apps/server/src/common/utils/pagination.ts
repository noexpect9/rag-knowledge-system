import type { PaginatedResult, PaginationQuery } from '@rag/shared';
import { PaginationDefaults } from '@rag/shared';

export interface ResolvedPagination {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
}

/** 统一收敛分页参数，防止负数、超大 pageSize 或小数 */
export function resolvePagination(query: PaginationQuery): ResolvedPagination {
  const rawPage = Number(query.page ?? PaginationDefaults.PAGE);
  const rawPageSize = Number(query.pageSize ?? PaginationDefaults.PAGE_SIZE);

  const page = Number.isFinite(rawPage) ? Math.max(1, Math.trunc(rawPage)) : 1;
  const pageSize = Number.isFinite(rawPageSize)
    ? Math.min(
        PaginationDefaults.MAX_PAGE_SIZE,
        Math.max(1, Math.trunc(rawPageSize)),
      )
    : PaginationDefaults.PAGE_SIZE;

  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

/** 组装统一分页返回结构 */
export function toPaginatedResult<T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number,
): PaginatedResult<T> {
  return {
    items,
    total,
    page,
    pageSize,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}
