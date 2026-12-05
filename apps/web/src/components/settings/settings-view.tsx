'use client';

import { useAuth } from '@/components/providers/auth-provider';
import { UserManagement } from '@/components/settings/user-management';
import { UserRoleLabel } from '@rag/shared';
import { LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export function SettingsView() {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
  };

  return (
    <main className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-6">
      <div>
        <h1 className="text-xl font-semibold">系统设置</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          查看当前账号信息；管理员可在此创建用户并调整角色。
        </p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary">
              {user.name.slice(0, 1)}
            </span>
            <div>
              <h2 className="text-base font-semibold">{user.name}</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Mail className="size-3.5" />
                {user.email}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="text-muted-foreground hover:border-destructive/40 hover:text-destructive"
          >
            <LogOut className="size-3.5" />
            {loggingOut ? '退出中...' : '退出登录'}
          </Button>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-3">
          <div>
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <UserRound className="size-3.5" />
              账号角色
            </dt>
            <dd className="mt-1 text-sm font-medium">
              {UserRoleLabel[user.role]}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              登录方式
            </dt>
            <dd className="mt-1 text-sm font-medium">JWT + HttpOnly Cookie</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">账号创建时间</dt>
            <dd className="mt-1 text-sm font-medium">
              {new Date(user.createdAt).toLocaleString('zh-CN')}
            </dd>
          </div>
        </dl>
      </Card>

      {user.role === 'ADMIN' ? (
        <UserManagement />
      ) : (
        <Card className="p-6">
          <h2 className="text-base font-semibold">用户管理</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            用户创建与角色调整仅对管理员开放。如需新增账号，请联系系统管理员。
          </p>
        </Card>
      )}
    </main>
  );
}
