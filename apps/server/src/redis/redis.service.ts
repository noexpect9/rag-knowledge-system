import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  readonly client: Redis;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('app.redis.host') ?? 'localhost';
    const port = this.config.get<number>('app.redis.port') ?? 6379;
    const password = this.config.get<string>('app.redis.password');

    this.client = new Redis({
      host,
      port,
      password,
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      retryStrategy: (times) =>
        times > 3 ? null : Math.min(times * 200, 1000),
    });

    // ioredis 在连接异常时会触发 error 事件，必须监听，否则会抛出未捕获异常
    this.client.on('error', (error: Error) => {
      this.logger.warn(`Redis 连接异常：${error.message}`);
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.client.connect();
      this.logger.log('Redis 连接成功');
    } catch (error) {
      // 第 1—6 周尚未使用队列，Redis 不可用不阻断服务启动
      this.logger.warn(
        `Redis 连接失败：${(error as Error).message}（暂不影响启动，接入 BullMQ 后需恢复）`,
      );
    }
  }

  async ping(): Promise<void> {
    await this.client.ping();
  }

  onModuleDestroy(): void {
    this.client.disconnect();
  }
}
