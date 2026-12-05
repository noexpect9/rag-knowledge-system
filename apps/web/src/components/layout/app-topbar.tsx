'use client';

import { UserRoleLabel } from '@rag/shared';
import { ChevronRight, UserRound } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { Badge } from '@/components/ui/badge';

interface AppTopbarProps {
  /** 面包屑文本，例如 ["知识库"] */
  breadcrumb: string[];
}

export function AppTopbar({ breadcrumb }: AppTopbarProps) {
  const { user } = useAuth();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border/60 bg-white/50 px-4 backdrop-blur-xl md:px-6">
      <nav className="flex min-w-0 items-center gap-3 text-sm">
        {breadcrumb.map((item, index) => (
          <span key={`${item}-${index}`} className="flex min-w-0 items-center gap-2">
            {index > 0 && <ChevronRight className="size-3.5 shrink-0 text-border" />}
            <span
              className={
                index === breadcrumb.length - 1
                  ? 'truncate font-medium text-foreground'
                  : 'truncate text-muted-foreground'
              }
            >
              {item}
            </span>
          </span>
        ))}
      </nav>

      <div className="flex shrink-0 items-center gap-3">
        <Badge variant="outline" className="hidden text-muted-foreground sm:inline-flex">
          {UserRoleLabel[user.role]}
        </Badge>
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <UserRound className="size-4" />
          </span>
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-[11px] text-muted-foreground">{user.email}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
