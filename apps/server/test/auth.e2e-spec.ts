import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type {
  AuthUser,
  KnowledgeBase,
  LoginResponse,
  PaginatedResult,
} from '@rag/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { AllExceptionsFilter } from './../src/common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './../src/common/interceptors/response.interceptor';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

interface Envelope<T> {
  code: number;
  message: string;
  data: T;
}

function envelope<T>(response: { body: unknown }): Envelope<T> {
  return response.body as Envelope<T>;
}

/**
 * 认证与知识库权限 e2e。
 * 前置条件：已执行 prisma:seed，存在 demo@example.com 与 admin@example.com。
 */
describe('认证与知识库权限 (e2e)', () => {
  const suffix = Date.now().toString(36);
  const kbName = `e2e 知识库 ${suffix}`;
  const reviewerEmail = `e2e-${suffix}@example.com`;

  let app: INestApplication<App>;
  let prisma: PrismaService;
  let demoAgent: ReturnType<typeof request.agent>;
  let adminAgent: ReturnType<typeof request.agent>;
  let reviewerAgent: ReturnType<typeof request.agent>;
  let knowledgeBaseId = '';
  let reviewerId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // 与 main.ts 保持一致，保证 e2e 覆盖的管道、异常与响应结构一致
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalInterceptors(new ResponseInterceptor());
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);

    demoAgent = request.agent(app.getHttpServer());
    adminAgent = request.agent(app.getHttpServer());
    reviewerAgent = request.agent(app.getHttpServer());
  });

  afterAll(async () => {
    if (knowledgeBaseId) {
      await prisma.knowledgeBase
        .delete({ where: { id: knowledgeBaseId } })
        .catch(() => undefined);
    }
    if (reviewerId) {
      await prisma.user
        .delete({ where: { id: reviewerId } })
        .catch(() => undefined);
    }
    await app.close();
  });

  it('未登录访问知识库返回 401', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/knowledge-bases')
      .expect(401);

    expect(envelope<null>(response).code).toBe(40100);
  });

  it('错误密码无法登录', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'demo@example.com', password: 'wrong-password' })
      .expect(401);

    expect(envelope<null>(response).message).toBe('邮箱或密码错误');
  });

  it('演示用户登录后可通过 Cookie 获取当前用户', async () => {
    const login = await demoAgent
      .post('/api/v1/auth/login')
      .send({ email: 'demo@example.com', password: 'Demo@123456' })
      .expect(200);

    const loginData = envelope<LoginResponse>(login).data;
    expect(loginData.user.email).toBe('demo@example.com');
    expect(loginData.user).not.toHaveProperty('passwordHash');

    const me = await demoAgent.get('/api/v1/auth/me').expect(200);
    expect(envelope<AuthUser>(me).data.email).toBe('demo@example.com');
  });

  it('管理员可创建普通用户，普通用户无权访问用户管理', async () => {
    await adminAgent
      .post('/api/v1/auth/login')
      .send({ email: 'admin@example.com', password: 'Admin@123456' })
      .expect(200);

    const created = await adminAgent
      .post('/api/v1/users')
      .send({
        email: reviewerEmail,
        name: 'e2e 评审用户',
        password: 'Reviewer123',
        role: 'USER',
      })
      .expect(201);
    reviewerId = envelope<AuthUser>(created).data.id;

    await reviewerAgent
      .post('/api/v1/auth/login')
      .send({ email: reviewerEmail, password: 'Reviewer123' })
      .expect(200);

    const forbidden = await reviewerAgent.get('/api/v1/users').expect(403);
    expect(envelope<null>(forbidden).code).toBe(40300);
  });

  it('知识库创建者之外的普通用户访问返回 403', async () => {
    const created = await demoAgent
      .post('/api/v1/knowledge-bases')
      .send({ name: kbName, description: 'e2e 权限校验' })
      .expect(201);

    const knowledgeBase = envelope<KnowledgeBase>(created).data;
    knowledgeBaseId = knowledgeBase.id;
    expect(knowledgeBase.ownerId).toBeTruthy();

    const forbidden = await reviewerAgent
      .get(`/api/v1/knowledge-bases/${knowledgeBaseId}`)
      .expect(403);
    expect(envelope<null>(forbidden).message).toBe('无权访问该知识库');

    const ownList = await reviewerAgent
      .get('/api/v1/knowledge-bases?page=1&pageSize=10')
      .expect(200);
    expect(envelope<PaginatedResult<KnowledgeBase>>(ownList).data.total).toBe(
      0,
    );

    await demoAgent
      .delete(`/api/v1/knowledge-bases/${knowledgeBaseId}`)
      .expect(200);
    knowledgeBaseId = '';
  });

  it('登出后 Cookie 失效', async () => {
    await demoAgent.post('/api/v1/auth/logout').expect(200);
    await demoAgent.get('/api/v1/auth/me').expect(401);
  });
});
