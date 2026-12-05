import { Injectable, Logger } from '@nestjs/common';
import type { HealthIndicatorResult, HealthResponse } from '@rag/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async check(): Promise<HealthResponse> {
    const [database, redis] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
    ]);

    return {
      status: database.status === 'up' && redis.status === 'up' ? 'up' : 'down',
      service: 'rag-knowledge-system-server',
      version: process.env.npm_package_version ?? '0.1.0',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      indicators: { database, redis },
    };
  }

  private async checkDatabase(): Promise<HealthIndicatorResult> {
    const startedAt = Date.now();
    try {
      await this.prisma.ping();
      return { status: 'up', latencyMs: Date.now() - startedAt };
    } catch (error) {
      const message = (error as Error).message;
      this.logger.warn(`数据库健康检查失败：${message}`);
      return {
        status: 'down',
        message,
        latencyMs: Date.now() - startedAt,
      };
    }
  }

  private async checkRedis(): Promise<HealthIndicatorResult> {
    const startedAt = Date.now();
    try {
      await this.redis.ping();
      return { status: 'up', latencyMs: Date.now() - startedAt };
    } catch (error) {
      const message = (error as Error).message;
      this.logger.warn(`Redis 健康检查失败：${message}`);
      return {
        status: 'down',
        message,
        latencyMs: Date.now() - startedAt,
      };
    }
  }
}
