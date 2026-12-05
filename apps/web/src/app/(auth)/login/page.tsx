import type { Metadata } from 'next';
import Image from 'next/image';
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { LoginForm } from '@/components/auth/login-form';

export const metadata: Metadata = {
  title: '登录 | 多格式文档知识库',
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* 左侧品牌区：桌面端展示，移动端隐藏 */}
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-white/60 bg-gradient-to-br from-white via-sky-50 to-blue-100 p-12 text-slate-900 lg:flex">
        <div className="absolute -left-24 top-1/3 size-[28rem] rounded-full bg-cyan-300/30 blur-3xl" />
        <div className="absolute -right-24 bottom-0 size-[26rem] rounded-full bg-blue-300/25 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <Image
              src="/icons/icon-192.png"
              alt="多格式知识库"
              width={40}
              height={40}
              priority
              className="size-10 rounded-xl object-cover"
            />
            <span className="text-lg font-semibold tracking-tight">多格式文档知识库问答系统</span>
          </div>

          <h1 className="mt-20 max-w-md bg-gradient-to-br from-slate-900 via-blue-800 to-cyan-600 bg-clip-text text-4xl font-semibold leading-tight tracking-tight text-transparent">
            让每一份文档
            <br />
            都成为可追溯的答案
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-600">
            基于检索增强生成（RAG）的企业级知识库：文档解析、向量检索、多轮问答与引用溯源，
            答案有据可查。
          </p>

          <ul className="mt-10 space-y-3 text-sm text-slate-600">
            {[
              '按知识库隔离检索，杜绝跨库串答',
              '回答附带文档、页码与原文引用',
              'JWT 鉴权与资源归属校验',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
          Next.js 16 · NestJS 11 · PostgreSQL + pgvector
        </p>
      </aside>

      <main className="flex flex-1 items-center justify-center p-5 md:p-10">
        {/* 读取 searchParams 属于动态数据，需要 Suspense 才能流式预渲染 */}
        <div className="w-full max-w-md rounded-[1.75rem] border border-white/70 bg-white/75 p-6 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.4)] backdrop-blur-xl md:p-8">
        <Suspense
          fallback={
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              加载登录页...
            </div>
          }
        >
          <LoginContent searchParams={searchParams} />
        </Suspense>
        </div>
      </main>
    </div>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawNext = typeof params.next === 'string' ? params.next : '/';
  // 只允许站内相对路径，避免被构造成开放重定向
  const nextPath =
    rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';

  return <LoginForm nextPath={nextPath} />;
}
