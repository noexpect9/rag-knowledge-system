'use client';

import type { LoginResponse } from '@rag/shared';
import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiPost } from '@/lib/api';

interface LoginFormProps {
  nextPath: string;
}

const DEMO_ACCOUNTS = [
  { label: '演示用户', email: 'demo@example.com', password: 'Demo@123456' },
  { label: '管理员', email: 'admin@example.com', password: 'Admin@123456' },
];

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setError(null);
    setSubmitting(true);
    try {
      await apiPost<LoginResponse>('/auth/login', {
        email: email.trim(),
        password,
      });
      router.replace(nextPath);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : '登录失败，请重试',
      );
      setSubmitting(false);
    }
  };

  const fillDemo = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  };

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 flex items-center gap-3 lg:hidden">
        <Image
          src="/icons/icon-192.png"
          alt="多格式知识库"
          width={36}
          height={36}
          priority
          className="size-9 rounded-xl object-cover"
        />
        <span className="text-base font-semibold">多格式知识库</span>
      </div>

      <h2 className="text-2xl font-semibold tracking-tight">登录</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        使用管理员分配的账号开始提问
      </p>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-6 space-y-4"
      >
        <div className="space-y-1.5">
          <Label htmlFor="email">邮箱</Label>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">密码</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="请输入密码"
              className="pr-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? '隐藏密码' : '显示密码'}
              className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </Button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Button type="submit" disabled={submitting} className="h-10 w-full">
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LogIn className="size-4" />
          )}
          {submitting ? '登录中...' : '登录'}
        </Button>
      </form>

      <div className="mt-8 rounded-2xl border border-dashed border-border/80 bg-slate-50/60 p-3.5">
        <p className="text-xs font-medium text-muted-foreground">
          演示账号（本地种子数据）
        </p>
        <div className="mt-2 flex gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <Button
              key={account.email}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fillDemo(account)}
              className="flex-1 text-xs text-muted-foreground"
            >
              {account.label}
            </Button>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-5 text-muted-foreground/80">
          demo@example.com / Demo@123456 · 管理员 admin@example.com /
          Admin@123456
        </p>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        没有账号？请联系系统管理员创建
      </p>
    </div>
  );
}
