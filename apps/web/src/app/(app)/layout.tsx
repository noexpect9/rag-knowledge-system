import type { ReactNode } from 'react';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { AuthProvider } from '@/components/providers/auth-provider';

/**
 * 聊天式后台外壳：左侧悬浮导航可收缩，右侧为独立圆角内容卡片。
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <div className="h-screen overflow-hidden bg-[#eef2f7] p-2.5 md:p-3">
        <div className="flex h-full gap-2.5 md:gap-3">
          <AppSidebar />
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
            {children}
          </div>
        </div>
      </div>
    </AuthProvider>
  );
}
