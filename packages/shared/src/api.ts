/**
 * 统一 API 响应结构。
 * 后端所有接口（含错误）都通过全局拦截器/异常过滤器返回该结构。
 */
export interface ApiResponse<T = unknown> {
  /** 业务状态码，0 表示成功，非 0 表示业务错误 */
  code: number;
  /** 人类可读的提示信息 */
  message: string;
  /** 业务数据，错误时通常为 null */
  data: T | null;
}

/** 业务状态码常量，避免在前后端散落魔法数字 */
export const ApiCode = {
  SUCCESS: 0,
  /** 参数校验失败 */
  BAD_REQUEST: 40000,
  /** 未登录或 Token 失效 */
  UNAUTHORIZED: 40100,
  /** 已登录但无权限访问该资源 */
  FORBIDDEN: 40300,
  /** 资源不存在 */
  NOT_FOUND: 40400,
  /** 资源冲突，例如邮箱或知识库名称重复 */
  CONFLICT: 40900,
  /** 请求体过大 */
  PAYLOAD_TOO_LARGE: 41300,
  /** 服务器内部错误 */
  INTERNAL_ERROR: 50000,
} as const;

export type ApiCodeValue = (typeof ApiCode)[keyof typeof ApiCode];

/**
 * 统一分页查询参数。
 * 约定：页码 page 从 1 开始，pageSize 为每页条数。
 */
export interface PaginationQuery {
  page?: number;
  pageSize?: number;
}

/** 统一分页返回结构 */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** 分页默认值与上限，前后端共用，避免校验规则不一致 */
export const PaginationDefaults = {
  PAGE: 1,
  PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
} as const;
