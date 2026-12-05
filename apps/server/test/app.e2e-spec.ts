import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { ResponseInterceptor } from './../src/common/interceptors/response.interceptor';
import { AppModule } from './../src/app.module';

describe('健康检查 (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // 与 main.ts 保持一致：统一响应结构
    app.useGlobalInterceptors(new ResponseInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health 返回统一结构与 up 状态', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);

    const body = res.body as {
      code: number;
      data: {
        status: string;
        indicators: { database: { status: string } };
      };
    };

    expect(body.code).toBe(0);
    expect(body.data.status).toBe('up');
    expect(body.data.indicators.database.status).toBe('up');
  });
});
