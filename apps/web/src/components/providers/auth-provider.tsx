'use client';

import type { AuthUser } from '@rag/shared';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ApiError, apiGet, apiPost } from '@/lib/api';

interface AuthContextValue {
  user: AuthUser;
  /** 退出登录：清理后端 Cookie 后回到登录页 */
  logout: () => Promise<void>;
  /** 重新拉取当前用户信息 */
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; user: AuthUser };

/**
 * 登录态 Provider：挂载时调用 GET /auth/me 验证 Cookie 是否仍然有效。
 * Proxy 只做乐观跳转，Token 失效或用户被删除时由这里兜底回登录页。
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const user = await apiGet<AuthUser>('/auth/me');
      setState({ status: 'ready', user });
    } catch (error) {
      if (error instanceof ApiError && error.isUnauthorized) {
        router.replace('/login');
        return;
      }
      setState({
        status: 'error',
        message:
          error instanceof Error ? error.message : '无法获取当前用户信息',
      });
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  const logout = useCallback(async () => {
    try {
      await apiPost('/auth/logout');
    } catch {
      // 即使请求失败也要回到登录页，避免用户卡在已失效的界面
    } finally {
      router.replace('/login');
      router.refresh();
    }
  }, [router]);

  const value = useMemo<AuthContextValue | null>(
    () =>
      state.status === 'ready'
        ? { user: state.user, logout, refresh: load }
        : null,
    [state, logout, load],
  );

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          正在验证登录状态...
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md p-6 text-center">
          <AlertCircle className="mx-auto size-8 text-danger" />
          <h1 className="mt-3 text-base font-semibold">无法连接后端服务</h1>
          <p className="mt-2 text-sm text-muted-foreground">{state.message}</p>
          <Button type="button" onClick={() => void load()} className="mt-5">
            <RefreshCw className="size-3.5" />
            重试
          </Button>
        </Card>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth 必须在 AuthProvider 内使用');
  }
  return context;
}
