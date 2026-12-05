/** 单个依赖组件的健康状态 */
export type HealthIndicatorStatus = 'up' | 'down';

export interface HealthIndicatorResult {
  status: HealthIndicatorStatus;
  /** 状态异常时的简短原因，正常时不返回 */
  message?: string;
  /** 探测耗时（毫秒） */
  latencyMs?: number;
}

/** GET /api/v1/health 返回结构 */
export interface HealthResponse {
  status: HealthIndicatorStatus;
  /** 服务名与版本，便于部署时确认运行实例 */
  service: string;
  version: string;
  /** 进程运行时长（秒） */
  uptimeSeconds: number;
  /** ISO 8601 时间戳 */
  timestamp: string;
  /** 各依赖组件探测结果 */
  indicators: {
    database: HealthIndicatorResult;
    redis: HealthIndicatorResult;
  };
}
