// 页面内容依赖登录态与浏览器 API，不参与 instant-navigation 预渲染校验
export const instant = false;

import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { ChatShell } from '@/components/chat/chat-shell';

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          正在加载对话...
        </div>
      }
    >
      <ChatShell />
    </Suspense>
  );
}
