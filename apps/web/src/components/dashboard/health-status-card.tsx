'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { apiGet } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { HealthIndicatorResult, HealthIndicatorStatus, HealthResponse } from '@rag/shared';
import { Activity, AlertCircle, CheckCircle2, Loader2, RefreshCw, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: HealthResponse };

const INDICATOR_LABELS: Record<keyof HealthResponse['indicators'], string> = {
  database: 'PostgreSQL (pgvector)',
  redis: 'Redis',
};

export function HealthStatusCard() {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const data = await apiGet<HealthResponse>('/health');
      setState({ kind: 'ready', data });
    } catch (error) {
      setState({ kind: 'error', message: (error as Error).message });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Activity className="size-4 text-primary" />
            服务健康检查
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            数据来自后端 <code className="font-mono text-xs">GET /api/v1/health</code>
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => void load()} disabled={state.kind === 'loading'}>
          <RefreshCw className={cn('size-3.5', state.kind === 'loading' && 'animate-spin')} />
          刷新
        </Button>
      </div>

      <div className="mt-5">
        {state.kind === 'loading' && (
          <div className="flex items-center gap-3 py-6 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            <Skeleton className="h-4 w-40" />
            <span className="sr-only">正在检测后端服务...</span>
          </div>
        )}

        {state.kind === 'error' && (
          <div className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger/5 p-4 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />
            <div>
              <p className="font-medium text-danger">无法连接后端服务</p>
              <p className="mt-1 text-muted-foreground">{state.message}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                请确认后端已启动：<code className="font-mono">pnpm dev:server</code>
              </p>
            </div>
          </div>
        )}

        {state.kind === 'ready' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <StatusIcon status={state.data.status} />
              <span className="font-medium">
                整体状态：{state.data.status === 'up' ? '正常' : '异常'}
              </span>
              <span className="ml-auto text-xs text-muted-foreground">
                运行 {state.data.uptimeSeconds}s · {state.data.service} v{state.data.version}
              </span>
            </div>

            <dl className="divide-y divide-border rounded-md border border-border">
              {(
                Object.entries(state.data.indicators) as [
                  keyof HealthResponse['indicators'],
                  HealthIndicatorResult,
                ][]
              ).map(([key, indicator]) => (
                <div key={key} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <StatusIcon status={indicator.status} />
                  <dt className="text-foreground">{INDICATOR_LABELS[key]}</dt>
                  <dd className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
                    {indicator.message && <span className="text-danger">{indicator.message}</span>}
                    {typeof indicator.latencyMs === 'number' && <span>{indicator.latencyMs} ms</span>}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="text-xs text-muted-foreground">
              检测时间：{new Date(state.data.timestamp).toLocaleString('zh-CN')}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

function StatusIcon({ status }: { status: HealthIndicatorStatus }) {
  if (status === 'up') {
    return <CheckCircle2 className="size-4 text-success" />;
  }
  return <XCircle className="size-4 text-danger" />;
}
