'use client';

import { useAuth } from '@/components/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { UserRoleLabel } from '@rag/shared';
import {
  FileText,
  History,
  Library,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/chat', label: '智能问答', icon: MessageSquare },
  { href: '/knowledge-bases', label: '知识库', icon: Library },
  { href: '/documents', label: '文档', icon: FileText },
  { href: '/qa-records', label: '问答记录', icon: History },
  { href: '/settings', label: '系统设置', icon: Settings },
];

const COLLAPSE_KEY = 'rag.sidebar.collapsed';

export function AppSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === '1');
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((previous) => {
      const next = !previous;
      window.localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      return next;
    });
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
  };

  return (
    <aside
      className={cn(
        'relative flex h-full w-[72px] shrink-0 flex-col rounded-2xl border border-border bg-card/95 shadow-[0_8px_30px_rgba(15,23,42,0.06)] backdrop-blur transition-[width] duration-300 ease-out md:w-[264px]',
        collapsed && 'md:w-[72px]',
      )}
    >
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        onClick={toggleCollapsed}
        aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
        title={collapsed ? '展开侧边栏' : '收起侧边栏'}
        className="absolute -right-3 top-20 z-20 hidden size-6 rounded-full bg-card text-muted-foreground shadow-sm hover:text-foreground md:flex"
      >
        {collapsed ? (
          <PanelLeftOpen className="size-3.5" />
        ) : (
          <PanelLeftClose className="size-3.5" />
        )}
      </Button>

      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-border/70 px-3 md:px-4">
        <Link href="/chat" className="shrink-0" aria-label="智能知识库">
          <Image
            src="/icons/icon-192.png"
            alt="智能知识库"
            width={36}
            height={36}
            priority
            className="size-9 rounded-xl object-cover shadow-sm"
          />
        </Link>
        <div
          className={cn(
            'hidden min-w-0 flex-1 md:block',
            collapsed && 'md:hidden',
          )}
        >
          <p className="truncate text-sm font-semibold">智能知识库</p>
          <p className="truncate text-[11px] text-muted-foreground">
            检索增强问答
          </p>
        </div>
      </div>

      <div className="shrink-0 p-2 md:p-3">
        <Button
          asChild
          className={cn('h-10 w-full rounded-xl', !collapsed && 'md:justify-start md:px-3')}
        >
          <Link href="/chat" title="新建对话">
          <Plus className="size-4 shrink-0" />
          <span
            className={cn(
              'hidden md:inline',
              collapsed && 'md:hidden',
            )}
          >
            新建对话
          </span>
          </Link>
        </Button>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-2 md:px-3">
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={cn(
                  'flex h-10 items-center justify-center gap-3 rounded-xl px-2 text-sm transition-colors md:justify-start md:px-3',
                  active
                    ? 'bg-primary/10 font-medium text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  collapsed && 'md:justify-center md:px-0',
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span
                  className={cn(
                    'hidden truncate md:inline',
                    collapsed && 'md:hidden',
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        {!collapsed && (
          <div className="mt-6 hidden md:block">
            <p className="px-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/70">
              最近对话
            </p>
            <div className="mt-2 rounded-xl border border-dashed border-border px-3 py-6 text-center text-[11px] leading-5 text-muted-foreground">
              暂无会话
              <br />
              点击「新建对话」开始
            </div>
          </div>
        )}
      </nav>

      <div className="shrink-0 border-t border-border/70 p-2 md:p-3">
        <div
          className={cn(
            'flex flex-col items-center gap-1.5 rounded-xl p-1 md:flex-row md:gap-2',
            collapsed && 'md:flex-col',
          )}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {user.name.slice(0, 1)}
          </span>
          <div
            className={cn(
              'hidden min-w-0 flex-1 md:block',
              collapsed && 'md:hidden',
            )}
          >
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {UserRoleLabel[user.role]}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            aria-label="退出登录"
            title="退出登录"
            className="text-muted-foreground hover:text-destructive"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
