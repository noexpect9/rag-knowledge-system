'use client';

import type {
  CreateKnowledgeBaseRequest,
  KnowledgeBase,
  PaginatedResult,
  UpdateKnowledgeBaseRequest,
} from '@rag/shared';
import { KnowledgeBaseLimits } from '@rag/shared';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Library,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';

type FormState =
  | { mode: 'create' }
  | { mode: 'edit'; knowledgeBase: KnowledgeBase }
  | null;

const PAGE_SIZE = 8;

export function KnowledgeBaseView() {
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [data, setData] = useState<PaginatedResult<KnowledgeBase> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [formState, setFormState] = useState<FormState>(null);
  const [deleting, setDeleting] = useState<KnowledgeBase | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(PAGE_SIZE),
        });
        if (keyword) params.set('keyword', keyword);
        const result = await apiGet<PaginatedResult<KnowledgeBase>>(
          `/knowledge-bases?${params.toString()}`,
        );
        if (!cancelled) setData(result);
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : '加载知识库失败',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [page, keyword, reloadKey]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextKeyword = keywordInput.trim();
    if (page === 1 && keyword === nextKeyword) {
      reload();
      return;
    }
    setPage(1);
    setKeyword(nextKeyword);
  };

  const clearSearch = () => {
    setKeywordInput('');
    if (keyword === '' && page === 1) {
      reload();
      return;
    }
    setKeyword('');
    setPage(1);
  };

  const handleSaved = (message: string) => {
    setFormState(null);
    setNotice(message);
    setKeyword('');
    setKeywordInput('');
    setPage(1);
    reload();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await apiDelete(`/knowledge-bases/${deleting.id}`);
      setDeleting(null);
      setNotice('知识库已删除');
      if (data && data.items.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        reload();
      }
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : '删除失败',
      );
      setDeleting(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <main className="min-h-0 flex-1 overflow-y-auto bg-muted/20">
      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-primary">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                <Library className="size-4" />
              </span>
              知识资产
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                知识库
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">
                集中管理文档与知识内容，为智能检索和问答提供可靠的数据来源。
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="lg"
            onClick={() => setFormState({ mode: 'create' })}
            className="w-full shadow-sm sm:w-auto"
          >
            <Plus className="size-4" />
            新建知识库
          </Button>
        </header>

        <div className="grid gap-3 sm:grid-cols-2">
          <Card className="border-border/60 bg-card/80 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Library className="size-5" />
              </span>
              <div>
                <p className="text-2xl font-semibold tracking-tight">
                  {data?.total ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">知识库总数</p>
              </div>
            </div>
          </Card>
          <Card className="border-border/60 bg-card/80 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">文档能力已就绪</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  可上传文档并用于检索问答
                </p>
              </div>
            </div>
          </Card>
        </div>

        <Card className="border-border/60 p-3 shadow-sm sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <form
              onSubmit={handleSearch}
              className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row"
            >
              <div className="relative min-w-0 flex-1 lg:max-w-lg">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={keywordInput}
                  onChange={(event) => setKeywordInput(event.target.value)}
                  placeholder="搜索知识库名称或描述"
                  className="bg-background pl-9"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" variant="secondary" className="flex-1 sm:flex-none">
                  搜索
                </Button>
                {keyword && (
                  <Button type="button" variant="ghost" onClick={clearSearch}>
                    <X className="size-3.5" />
                    清除
                  </Button>
                )}
              </div>
            </form>

            <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-3 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
              <p className="text-xs text-muted-foreground">
                {keyword ? `“${keyword}”的搜索结果` : '全部知识库'}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={reload}
                disabled={loading}
              >
                <RefreshCw className={loading ? 'size-3.5 animate-spin' : 'size-3.5'} />
                刷新
              </Button>
            </div>
          </div>
        </Card>

        {notice && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-4 shrink-0" />
            <span className="font-medium">{notice}</span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger/5 px-4 py-3 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-danger">操作失败</p>
              <p className="mt-0.5 text-muted-foreground">{error}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setError(null)}
              className="size-8"
              aria-label="关闭错误提示"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        )}

        <section aria-label="知识库列表" className="space-y-4">
          {loading && (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Card
                  key={`skeleton-${index}`}
                  className="border-border/50 p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <Skeleton className="size-11 rounded-xl" />
                    <Skeleton className="size-8 rounded-md" />
                  </div>
                  <Skeleton className="mt-5 h-5 w-2/3" />
                  <Skeleton className="mt-3 h-4 w-full" />
                  <Skeleton className="mt-2 h-4 w-4/5" />
                  <div className="mt-6 flex items-center justify-between">
                    <Skeleton className="h-5 w-24 rounded-md" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                </Card>
              ))}
            </div>
          )}

          {!loading && data && data.items.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.items.map((item) => (
                <Card
                  key={item.id}
                  className="group flex min-h-60 flex-col border-border/50 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/10">
                      <Library className="size-5" />
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`${item.name}的更多操作`}
                          className="size-8 text-muted-foreground"
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem
                          onSelect={() =>
                            setFormState({ mode: 'edit', knowledgeBase: item })
                          }
                        >
                          <Pencil />
                          编辑
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={() => setDeleting(item)}
                          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                        >
                          <Trash2 />
                          删除
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="mt-4 min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold tracking-tight" title={item.name}>
                      {item.name}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                      {item.description || '暂无描述，可通过编辑补充知识库的用途和内容范围。'}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <Badge
                      variant="secondary"
                      className="border-0 bg-primary/10 font-medium text-primary hover:bg-primary/10"
                    >
                      知识库
                    </Badge>
                    <Badge
                      variant="outline"
                      className="border-emerald-500/20 bg-emerald-500/5 font-medium text-emerald-700 dark:text-emerald-300"
                    >
                      <span className="mr-1.5 size-1.5 rounded-full bg-emerald-500" />
                      可用
                    </Badge>
                  </div>

                  <div className="mt-4 flex items-center gap-1.5 border-t border-border/50 pt-4 text-xs text-muted-foreground">
                    <CalendarClock className="size-3.5" />
                    <span>更新于 {formatTime(item.updatedAt)}</span>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {!loading && data?.items.length === 0 && (
            <Card className="border-dashed border-border/70 bg-card/60 px-6 py-16 text-center shadow-none sm:py-20">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                {keyword ? <Search className="size-6" /> : <FileText className="size-6" />}
              </span>
              <p className="mt-5 font-semibold">
                {keyword ? '没有匹配的知识库' : '创建你的第一个知识库'}
              </p>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                {keyword
                  ? '没有找到相关结果，请尝试更换关键词或清除当前搜索条件。'
                  : '创建知识库后，即可上传文档、组织知识内容并用于智能检索。'}
              </p>
              <div className="mt-5 flex justify-center">
                {keyword ? (
                  <Button type="button" variant="outline" onClick={clearSearch}>
                    <X className="size-4" />
                    清除搜索
                  </Button>
                ) : (
                  <Button type="button" onClick={() => setFormState({ mode: 'create' })}>
                    <Plus className="size-4" />
                    新建知识库
                  </Button>
                )}
              </div>
            </Card>
          )}

          {!loading && data && data.totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-lg border border-border/50 bg-card/70 px-4 py-3 sm:flex-row">
              <span className="text-xs text-muted-foreground">
                第 {data.page} / {data.totalPages} 页 · 共 {data.total} 个
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft className="size-3.5" />
                  上一页
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPage((current) => Math.min(data.totalPages, current + 1))
                  }
                  disabled={page >= data.totalPages}
                >
                  下一页
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </section>

        <Modal
          open={formState !== null}
          title={formState?.mode === 'edit' ? '编辑知识库' : '新建知识库'}
          description={
            formState?.mode === 'edit'
              ? '修改知识库基本信息，不会影响其中已有的文档与检索数据。'
              : '知识库用于组织文档并隔离检索范围，名称在个人空间内不可重复。'
          }
          onClose={() => setFormState(null)}
        >
          {formState && (
            <KnowledgeBaseForm
              initial={
                formState.mode === 'edit' ? formState.knowledgeBase : undefined
              }
              onClose={() => setFormState(null)}
              onSaved={handleSaved}
            />
          )}
        </Modal>

        <ConfirmDialog
          open={deleting !== null}
          title="删除知识库"
          description={`确定删除「${deleting?.name ?? ''}」吗？删除后不可恢复，请确认其中的文档与知识数据已不再需要。`}
          loading={deleteLoading}
          onClose={() => setDeleting(null)}
          onConfirm={() => void handleDelete()}
        />
      </div>
    </main>
  );
}

interface KnowledgeBaseFormProps {
  initial?: KnowledgeBase;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function KnowledgeBaseForm({
  initial,
  onClose,
  onSaved,
}: KnowledgeBaseFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('知识库名称不能为空');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (initial) {
        const payload: UpdateKnowledgeBaseRequest = {
          name: trimmedName,
          description: description.trim(),
        };
        await apiPatch<KnowledgeBase>(
          `/knowledge-bases/${initial.id}`,
          payload,
        );
        onSaved('知识库已更新');
      } else {
        const payload: CreateKnowledgeBaseRequest = {
          name: trimmedName,
          description: description.trim(),
        };
        await apiPost<KnowledgeBase>('/knowledge-bases', payload);
        onSaved('知识库创建成功');
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : '保存失败',
      );
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <div>
        <Label htmlFor="kb-name" className="mb-1.5">
          名称 <span className="text-danger">*</span>
        </Label>
        <Input
          id="kb-name"
          autoFocus
          required
          maxLength={KnowledgeBaseLimits.NAME_MAX}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="例如：毕业设计资料库"
        />
        <p className="mt-1 text-right text-[11px] text-muted-foreground">
          {name.length}/{KnowledgeBaseLimits.NAME_MAX}
        </p>
      </div>

      <div>
        <Label htmlFor="kb-description" className="mb-1.5">
          描述
        </Label>
        <Textarea
          id="kb-description"
          rows={4}
          maxLength={KnowledgeBaseLimits.DESCRIPTION_MAX}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="简要说明该知识库的用途、文档范围等"
          className="resize-none"
        />
        <p className="mt-1 text-right text-[11px] text-muted-foreground">
          {description.length}/{KnowledgeBaseLimits.DESCRIPTION_MAX}
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
          取消
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="size-3.5 animate-spin" />}
          {initial ? '保存修改' : '创建知识库'}
        </Button>
      </div>
    </form>
  );
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
