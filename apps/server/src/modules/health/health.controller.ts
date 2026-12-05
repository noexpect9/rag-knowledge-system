import { Controller, Get, Res } from '@nestjs/common';
import type { HealthResponse } from '@rag/shared';
import type { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { HealthService } from './health.service';

/** 健康检查供部署探针使用，不要求登录 */
@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  /**
   * GET /api/v1/health
   * 健康时返回 200，任一依赖不可用时返回 503，便于负载均衡/部署脚本判断。
   */
  @Get()
  async check(
    @Res({ passthrough: true }) res: Response,
  ): Promise<HealthResponse> {
    const result = await this.healthService.check();
    res.status(result.status === 'up' ? 200 : 503);
    return result;
  }
}
