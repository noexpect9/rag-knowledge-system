'use client';

import { useAuth } from '@/components/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { apiDelete, apiGet } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ConversationSummary, PaginatedResult } from '@rag/shared';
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
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  code: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/chat', label: '智能问答', icon: MessageSquare, code: '01' },
  { href: '/knowledge-bases', label: '知识库', icon: Library, code: '02' },
  { href: '/documents', label: '文档', icon: FileText, code: '03' },
  { href: '/qa-records', label: '问答记录', icon: History, code: '04' },
  { href: '/settings', label: '系统设置', icon: Settings, code: '05' },
];

const COLLAPSE_KEY = 'rag.sidebar.collapsed';

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);

  const loadConversations = useCallback(async () => {
    try {
      const result = await apiGet<PaginatedResult<ConversationSummary>>(
        '/conversations?page=1&pageSize=30',
      );
      setConversations(result.items);
    } catch {
      // 会话列表加载失败不影响主导航
    }
  }, []);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === '1');
  }, []);

  useEffect(() => {
    void loadConversations();
    const handler = () => void loadConversations();
    window.addEventListener('conversations:changed', handler);
    return () => window.removeEventListener('conversations:changed', handler);
  }, [loadConversations]);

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

  const handleDeleteConversation = async (
    event: React.MouseEvent,
    id: string,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      await apiDelete(`/conversations/${id}`);
      setConversations((previous) =>
        previous.filter((item) => item.id !== id),
      );
      if (new URLSearchParams(window.location.search).get('c') === id) {
        router.push('/chat');
      }
    } catch {
      // 删除失败时保留列表
    }
  };

  return (
    <aside
      className={cn(
        'relative flex h-full w-[72px] shrink-0 flex-col rounded-[1.5rem] border border-white/80 bg-white/85 shadow-[0_24px_70px_-32px_rgba(37,99,235,0.3)] backdrop-blur-xl transition-[width] duration-300 ease-out md:w-[264px]',
        collapsed && 'md:w-[72px]',
      )}
    >
      <button
        type="button"
        onClick={toggleCollapsed}
        aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
        title={collapsed ? '展开侧边栏' : '收起侧边栏'}
        className="absolute -right-3 top-20 z-20 hidden size-6 items-center justify-center rounded-full border border-blue-100 bg-white text-slate-400 shadow-md transition-colors hover:text-blue-600 md:flex"
      >
        {collapsed ? (
          <PanelLeftOpen className="size-3.5" />
        ) : (
          <PanelLeftClose className="size-3.5" />
        )}
      </button>

      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-slate-100 px-3 md:px-4">
        <Link
          href="/chat"
          className="shrink-0 rounded-2xl ring-2 ring-white shadow-sm"
          aria-label="多格式知识库"
        >
          <Image
            src="/icons/icon-192.png"
            alt="多格式知识库"
            width={36}
            height={36}
            priority
            className="size-9 rounded-2xl object-cover"
          />
        </Link>
        <div
          className={cn(
            'hidden min-w-0 flex-1 md:block',
            collapsed && 'md:hidden',
          )}
        >
          <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
            多格式知识库
          </p>
          <p className="truncate font-mono text-[9px] uppercase tracking-[0.18em] text-blue-500/80">
            AI Knowledge Engine
          </p>
        </div>
      </div>

      <div className="shrink-0 p-2 md:p-3">
        <Button
          asChild
          className={cn(
            'h-10 w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/25 hover:from-blue-500 hover:to-cyan-400',
            !collapsed && 'md:justify-start md:px-3',
          )}
        >
          <Link href="/chat" title="新建对话">
            <Plus className="size-4 shrink-0" />
            <span className={cn('hidden md:inline', collapsed && 'md:hidden')}>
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
                  'group flex h-10 items-center justify-center gap-3 rounded-xl px-2 text-sm transition-colors md:justify-start md:px-3',
                  active
                    ? 'bg-gradient-to-r from-blue-50 to-cyan-50/70 font-medium text-blue-700 ring-1 ring-blue-100'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900',
                  collapsed && 'md:justify-center md:px-0',
                )}
              >
                <Icon
                  className={cn(
                    'size-4 shrink-0',
                    active
                      ? 'text-blue-600'
                      : 'text-slate-400 group-hover:text-blue-500',
                  )}
                />
                <span
                  className={cn(
                    'hidden flex-1 truncate md:inline',
                    collapsed && 'md:hidden',
                  )}
                >
                  {item.label}
                </span>
                <span
                  className={cn(
                    'hidden font-mono text-[9px] tracking-wider md:inline',
                    active ? 'text-blue-400' : 'text-slate-300',
                    collapsed && 'md:hidden',
                  )}
                >
                  {item.code}
                </span>
              </Link>
            );
          })}
        </div>

        {!collapsed && (
          <div className="mt-6 hidden md:block">
            <p className="px-3 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400">
              Recent Chats
            </p>
            {conversations.length === 0 ? (
              <div className="mt-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-3 py-6 text-center text-[11px] leading-5 text-slate-400">
                暂无会话
                <br />
                点击「新建对话」开始
              </div>
            ) : (
              <div className="mt-2 space-y-0.5">
                {conversations.map((conversation) => (
                  <div key={conversation.id} className="group relative">
                    <Link
                      href={`/chat?c=${conversation.id}`}
                      title={conversation.title}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 pr-8 text-xs text-slate-500 transition-colors hover:bg-blue-50/60 hover:text-blue-700"
                    >
                      <MessageSquare className="size-3.5 shrink-0 text-slate-300 group-hover:text-blue-400" />
                      <span className="truncate">{conversation.title}</span>
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="删除会话"
                      className="absolute right-0.5 top-1/2 size-6 -translate-y-1/2 text-slate-400 opacity-0 hover:bg-white hover:text-rose-500 group-hover:opacity-100"
                      onClick={(event) =>
                        void handleDeleteConversation(event, conversation.id)
                      }
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </nav>

      <div className="shrink-0 border-t border-slate-100 p-2 md:p-3">
        <div
          className={cn(
            'flex flex-col items-center gap-1.5 rounded-xl p-1 md:flex-row md:gap-2',
            collapsed && 'md:flex-col',
          )}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-xs font-semibold text-white shadow-sm">
            {user.name.slice(0, 1)}
          </span>
          <div
            className={cn(
              'hidden min-w-0 flex-1 md:block',
              collapsed && 'md:hidden',
            )}
          >
            <p className="truncate text-sm font-medium text-slate-900">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {UserRoleLabel[user.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            aria-label="退出登录"
            title="退出登录"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-rose-500 disabled:opacity-50"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
