'use client';

import type {
  ConversationSummary,
  PaginatedResult,
  StatisticsOverview,
} from '@rag/shared';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Library,
  Loader2,
  MessageSquare,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiDelete, apiGet } from '@/lib/api';

const PAGE_SIZE = 10;

export function RecordsView() {
  const [overview, setOverview] = useState<StatisticsOverview | null>(null);
  const [data, setData] = useState<PaginatedResult<ConversationSummary> | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ConversationSummary | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [stats, conversations] = await Promise.all([
        apiGet<StatisticsOverview>('/statistics/overview'),
        apiGet<PaginatedResult<ConversationSummary>>(
          `/conversations?page=${page}&pageSize=${PAGE_SIZE}`,
        ),
      ]);
      setOverview(stats);
      setData(conversations);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : '加载问答记录失败',
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await apiDelete(`/conversations/${deleting.id}`);
      setDeleting(null);
      if (data && data.items.length === 1 && page > 1) {
        setPage((value) => value - 1);
      } else {
        void load();
      }
      window.dispatchEvent(new Event('conversations:changed'));
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : '删除会话失败',
      );
      setDeleting(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  const filtered = data?.items.filter((item) =>
    keyword
      ? item.title.toLowerCase().includes(keyword.toLowerCase()) ||
        (item.knowledgeBaseName ?? '')
          .toLowerCase()
          .includes(keyword.toLowerCase())
      : true,
  );

  return (
    <main className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-6">
      <div>
        <h1 className="text-xl font-semibold">问答记录</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          查看历史会话与引用来源，并跟踪当前账号的知识库使用情况。
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Library className="size-4" />}
          label="知识库"
          value={overview?.knowledgeBases}
        />
        <StatCard
          icon={<FileText className="size-4" />}
          label="文档 / 分块"
          value={
            overview ? `${overview.documents} / ${overview.chunks}` : undefined
          }
        />
        <StatCard
          icon={<MessageSquare className="size-4" />}
          label="会话 / 问答"
          value={
            overview
              ? `${overview.conversations} / ${overview.messages}`
              : undefined
          }
        />
        <StatCard
          icon={<Sparkles className="size-4" />}
          label="已完成 / 失败"
          value={
            overview ? `${overview.completed} / ${overview.failed}` : undefined
          }
        />
      </div>

      <Card className="gap-0 overflow-hidden rounded-lg">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索会话标题或知识库"
              className="pl-8"
            />
          </div>
          <span className="ml-auto text-xs text-muted-foreground">
            共 {data?.total ?? 0} 个会话
          </span>
        </div>

        {error && (
          <div className="mx-4 mt-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="px-4">会话</TableHead>
              <TableHead className="px-4">知识库</TableHead>
              <TableHead className="w-24 px-4">消息数</TableHead>
              <TableHead className="w-44 px-4">更新时间</TableHead>
              <TableHead className="w-28 px-4 text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading &&
              Array.from({ length: 4 }).map((_, index) => (
                <TableRow key={`skeleton-${index}`}>
                  <TableCell className="px-4 py-4">
                    <Skeleton className="h-4 w-52" />
                  </TableCell>
                  <TableCell className="px-4">
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="px-4">
                    <Skeleton className="h-4 w-10" />
                  </TableCell>
                  <TableCell className="px-4">
                    <Skeleton className="h-4 w-28" />
                  </TableCell>
                  <TableCell />
                </TableRow>
              ))}

            {!loading &&
              filtered?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="px-4 py-4">
                    <p className="max-w-md truncate font-medium">{item.title}</p>
                  </TableCell>
                  <TableCell className="px-4">
                    <Badge variant="secondary">
                      {item.knowledgeBaseName ?? '未知知识库'}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 text-muted-foreground">
                    {item.messageCount ?? 0}
                  </TableCell>
                  <TableCell className="px-4 text-xs text-muted-foreground">
                    {new Date(item.updatedAt).toLocaleString('zh-CN')}
                  </TableCell>
                  <TableCell className="px-4">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        asChild
                        aria-label="打开会话"
                        title="打开会话"
                      >
                        <Link href={`/chat?c=${item.id}`}>
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleting(item)}
                        aria-label="删除会话"
                        title="删除会话"
                        className="hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>

        {!loading && filtered?.length === 0 && (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <MessageSquare className="size-5" />
            </span>
            <p className="mt-4 text-sm font-medium">
              {keyword ? '没有匹配的会话' : '还没有问答记录'}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {keyword ? '试试其他关键词' : '前往智能问答开始第一次对话'}
            </p>
            {!keyword && (
              <Button asChild className="mt-4">
                <Link href="/chat">去提问</Link>
              </Button>
            )}
          </div>
        )}

        {!loading && data && data.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <span className="text-xs text-muted-foreground">
              第 {data.page} / {data.totalPages} 页
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="size-3.5" />
                上一页
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setPage((value) => Math.min(data.totalPages, value + 1))
                }
                disabled={page >= data.totalPages}
              >
                下一页
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={deleting !== null}
        title="删除会话"
        description={`确定删除「${deleting?.title ?? ''}」吗？会话消息与引用记录将一并删除。`}
        loading={deleteLoading}
        onClose={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
      />
    </main>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string | number;
}) {
  return (
    <Card className="gap-0 rounded-lg p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="text-primary">{icon}</span>
        {label}
      </div>
      <p className="mt-2 text-lg font-semibold">
        {value === undefined ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        ) : (
          value
        )}
      </p>
    </Card>
  );
}
