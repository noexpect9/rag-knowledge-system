import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('PostgreSQL 连接成功');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /** 健康检查用：执行最轻量查询，确认连接真实可用 */
  async ping(): Promise<void> {
    await this.$queryRaw`SELECT 1`;
  }
}
