/**
 * 开发/演示种子数据。
 * 运行：pnpm --filter @rag/server prisma:seed
 * 注意：仅用于本地和演示环境，生产环境必须使用独立强密码。
 */
import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

const SEED_USERS = [
  {
    email: 'admin@example.com',
    name: '系统管理员',
    role: 'ADMIN' as const,
    password: 'Admin@123456',
  },
  {
    email: 'demo@example.com',
    name: '演示用户',
    role: 'USER' as const,
    password: 'Demo@123456',
  },
];

async function main(): Promise<void> {
  for (const seed of SEED_USERS) {
    const passwordHash = await hash(seed.password, 10);
    await prisma.user.upsert({
      where: { email: seed.email },
      update: {
        name: seed.name,
        role: seed.role,
        passwordHash,
      },
      create: {
        email: seed.email,
        name: seed.name,
        role: seed.role,
        passwordHash,
      },
    });
  }

  const demo = await prisma.user.findUniqueOrThrow({
    where: { email: 'demo@example.com' },
  });

  await prisma.knowledgeBase.upsert({
    where: {
      ownerId_name: { ownerId: demo.id, name: '毕业设计资料库' },
    },
    update: {},
    create: {
      name: '毕业设计资料库',
      description:
        '用于演示第二阶段知识库管理：创建、编辑、搜索、分页与删除。',
      ownerId: demo.id,
    },
  });

  console.log('种子数据已就绪：');
  for (const seed of SEED_USERS) {
    console.log(`  ${seed.role.padEnd(5)} ${seed.email} / ${seed.password}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error('种子数据写入失败：', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
