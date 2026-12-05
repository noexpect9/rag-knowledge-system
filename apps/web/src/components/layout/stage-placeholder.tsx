import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface StagePlaceholderProps {
  title: string;
  stage: string;
  description: string;
  features: string[];
  icon: ReactNode;
  actionHref?: string;
  actionLabel?: string;
}

/**
 * 后续阶段页面占位，保证侧边导航完整且不出现 404。
 * 每个占位明确标注计划周次和验收内容，避免把骨架误认为已完成功能。
 */
export function StagePlaceholder({
  title,
  stage,
  description,
  features,
  icon,
  actionHref = '/knowledge-bases',
  actionLabel = '先去管理知识库',
}: StagePlaceholderProps) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {icon}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold">{title}</h1>
              <Badge variant="secondary">{stage} 接入</Badge>
            </div>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </div>
        </div>

        <Card className="mt-6 p-6">
          <h2 className="text-sm font-semibold">该阶段计划包含</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" />
                {feature}
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-md border border-dashed border-border bg-muted/30 px-4 py-3 text-xs leading-5 text-muted-foreground">
            当前为第二阶段交付，页面尚未接入业务接口，不对应任何真实数据。
          </div>
          <Button asChild variant="link" className="mt-5 px-0">
            <Link href={actionHref}>
              {actionLabel}
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </Card>
      </div>
    </main>
  );
}
