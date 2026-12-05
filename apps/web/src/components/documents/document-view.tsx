'use client';

import {
  DocumentStatus,
  DocumentUploadLimits,
  type Document,
  type KnowledgeBase,
  type PaginatedResult,
} from '@rag/shared';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  RotateCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiDelete, apiGet, apiPost, apiPostForm } from '@/lib/api';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: DocumentStatus.UPLOADED, label: '已上传' },
  { value: DocumentStatus.PROCESSING, label: '处理中' },
  { value: DocumentStatus.COMPLETED, label: '已完成' },
  { value: DocumentStatus.FAILED, label: '失败' },
] as const;

const STATUS_META: Record<Document['status'], { label: string; className: string }> = {
  UPLOADED: { label: '已上传', className: 'bg-blue-500/10 text-blue-600' },
  PROCESSING: { label: '处理中', className: 'bg-amber-500/10 text-amber-600' },
  COMPLETED: { label: '已完成', className: 'bg-success/10 text-success' },
  FAILED: { label: '失败', className: 'bg-danger/10 text-danger' },
};

export function DocumentView() {
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [knowledgeBaseId, setKnowledgeBaseId] = useState('');
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<Document['status'] | ''>('');
  const [data, setData] = useState<PaginatedResult<Document> | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [detail, setDetail] = useState<Document | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleting, setDeleting] = useState<Document | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;
    const loadKnowledgeBases = async () => {
      try {
        const result = await apiGet<PaginatedResult<KnowledgeBase>>(
          '/knowledge-bases?page=1&pageSize=100',
        );
        if (!cancelled) {
          setKnowledgeBases(result.items);
          setKnowledgeBaseId((current) => current || result.items[0]?.id || '');
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : '加载知识库失败');
        }
      } finally {
        if (!cancelled) setInitialLoading(false);
      }
    };
    void loadKnowledgeBases();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!knowledgeBaseId) {
      setData(null);
      return;
    }
    let cancelled = false;
    const loadDocuments = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(PAGE_SIZE),
        });
        if (keyword) params.set('keyword', keyword);
        if (status) params.set('status', status);
        const result = await apiGet<PaginatedResult<Document>>(
          `/knowledge-bases/${knowledgeBaseId}/documents?${params.toString()}`,
        );
        if (!cancelled) setData(result);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : '加载文档失败');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadDocuments();
    return () => {
      cancelled = true;
    };
  }, [knowledgeBaseId, keyword, page, reloadKey, status]);

  useEffect(() => {
    if (!data?.items.some((item) => item.status === 'PROCESSING')) return;
    const timer = window.setInterval(reload, 3000);
    return () => window.clearInterval(timer);
  }, [data, reload]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const changeKnowledgeBase = (id: string) => {
    setKnowledgeBaseId(id);
    setPage(1);
    setKeyword('');
    setKeywordInput('');
    setStatus('');
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextKeyword = keywordInput.trim();
    if (page === 1 && keyword === nextKeyword) reload();
    else {
      setPage(1);
      setKeyword(nextKeyword);
    }
  };

  const clearSearch = () => {
    setKeywordInput('');
    setKeyword('');
    setPage(1);
  };

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile || !knowledgeBaseId || uploading) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      await apiPostForm<Document>(
        `/knowledge-bases/${knowledgeBaseId}/documents`,
        formData,
      );
      setUploadOpen(false);
      setSelectedFile(null);
      setNotice('文档上传成功');
      setPage(1);
      reload();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const showDetail = async (document: Document) => {
    setDetail(document);
    setDetailLoading(true);
    setError(null);
    try {
      setDetail(await apiGet<Document>(`/documents/${document.id}`));
    } catch (detailError) {
      setDetail(null);
      setError(detailError instanceof Error ? detailError.message : '加载文档详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleReprocess = async (document: Document) => {
    try {
      await apiPost(`/documents/${document.id}/reprocess`);
      setNotice('已重新加入处理队列');
      reload();
    } catch (reprocessError) {
      setError(
        reprocessError instanceof Error ? reprocessError.message : '重新处理失败',
      );
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await apiDelete<{ success: boolean }>(`/documents/${deleting.id}`);
      setDeleting(null);
      setNotice('文档已删除');
      if (data && data.items.length === 1 && page > 1) setPage((value) => value - 1);
      else reload();
    } catch (deleteError) {
      setDeleting(null);
      setError(deleteError instanceof Error ? deleteError.message : '删除失败');
    } finally {
      setDeleteLoading(false);
    }
  };

  const selectedKnowledgeBase = knowledgeBases.find((item) => item.id === knowledgeBaseId);

  return (
    <main className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">文档管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            上传并管理知识库中的 PDF、DOCX、TXT 和 Markdown 文档。
          </p>
        </div>
        <Button type="button" onClick={() => setUploadOpen(true)} disabled={!knowledgeBaseId}>
          <Upload className="size-4" />
          上传文档
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={knowledgeBaseId || undefined} onValueChange={changeKnowledgeBase} disabled={initialLoading || knowledgeBases.length === 0}>
          <SelectTrigger className="min-w-48" aria-label="选择知识库"><SelectValue placeholder="暂无知识库" /></SelectTrigger>
          <SelectContent>{knowledgeBases.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
        </Select>
        <form onSubmit={handleSearch} className="flex min-w-64 flex-1 gap-2 sm:max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={keywordInput} onChange={(event) => setKeywordInput(event.target.value)} disabled={!knowledgeBaseId} placeholder="搜索文件名" className="pl-9" />
          </div>
          <Button type="submit" variant="outline" disabled={!knowledgeBaseId}>搜索</Button>
          {keyword && <Button type="button" variant="ghost" onClick={clearSearch}><X className="size-3.5" />清除</Button>}
        </form>
        <Select value={status || 'all'} onValueChange={(value) => { setStatus(value === 'all' ? '' : value as Document['status']); setPage(1); }} disabled={!knowledgeBaseId}>
          <SelectTrigger aria-label="筛选文档状态"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUS_OPTIONS.map((option) => <SelectItem key={option.value || 'all'} value={option.value || 'all'}>{option.label}</SelectItem>)}</SelectContent>
        </Select>
        <Button type="button" variant="outline" onClick={reload} disabled={loading || !knowledgeBaseId} className="ml-auto">
          <RefreshCw className={loading ? 'size-3.5 animate-spin' : 'size-3.5'} />刷新
        </Button>
      </div>

      {notice && <div className="rounded-md border border-success/30 bg-success/5 px-4 py-2.5 text-sm text-success">{notice}</div>}
      {error && (
        <div className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />
          <div className="min-w-0 flex-1"><p className="font-medium text-danger">操作失败</p><p className="mt-0.5 text-muted-foreground">{error}</p></div>
          <Button type="button" variant="ghost" size="icon-sm" onClick={() => setError(null)} aria-label="关闭错误提示"><X className="size-3.5" /></Button>
        </div>
      )}

      <Card className="gap-0 overflow-hidden rounded-lg">
        <div className="flex items-center justify-between border-b border-border px-4 py-3 text-xs text-muted-foreground">
          <span>{selectedKnowledgeBase ? `${selectedKnowledgeBase.name} · 共 ${data?.total ?? 0} 个文档` : '请先创建知识库'}</span>
          {keyword && <span>关键词：{keyword}</span>}
        </div>
        <Table className="min-w-[760px]">
          <TableHeader className="bg-muted/40"><TableRow><TableHead className="px-4">文件名</TableHead><TableHead className="w-28 px-4">大小</TableHead><TableHead className="w-28 px-4">状态</TableHead><TableHead className="w-44 px-4">上传时间</TableHead><TableHead className="w-28 px-4 text-right">操作</TableHead></TableRow></TableHeader>
          <TableBody>
            {loading && Array.from({ length: 4 }).map((_, index) => <TableRow key={index}><TableCell className="px-4 py-4"><Skeleton className="h-4 w-52" /></TableCell><TableCell className="px-4"><Skeleton className="h-4 w-16" /></TableCell><TableCell className="px-4"><Skeleton className="h-5 w-14" /></TableCell><TableCell className="px-4"><Skeleton className="h-4 w-28" /></TableCell><TableCell /></TableRow>)}
            {!loading && data?.items.map((item) => { const statusMeta = STATUS_META[item.status]; return <TableRow key={item.id}><TableCell className="px-4 py-4"><div className="flex items-center gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><FileText className="size-4" /></span><div className="min-w-0"><p className="max-w-md truncate font-medium" title={item.originalName}>{item.originalName}</p><p className="mt-0.5 text-xs uppercase text-muted-foreground">{item.extension.replace('.', '')}</p></div></div></TableCell><TableCell className="px-4 text-xs text-muted-foreground">{formatSize(item.size)}</TableCell><TableCell className="px-4"><div className="space-y-0.5"><Badge variant="secondary" className={statusMeta.className}>{statusMeta.label}</Badge>{item.status === 'PROCESSING' && item.task ? <p className="text-[10px] text-muted-foreground">{item.task.progress}%</p> : item.chunkCount ? <p className="text-[10px] text-muted-foreground">{item.chunkCount} 块</p> : null}</div></TableCell><TableCell className="px-4 text-xs text-muted-foreground">{formatTime(item.createdAt)}</TableCell><TableCell className="px-4"><div className="flex justify-end gap-1"><Button type="button" variant="ghost" size="icon-sm" onClick={() => void showDetail(item)} aria-label={`查看 ${item.originalName}`} title="查看详情"><Eye className="size-3.5" /></Button><Button type="button" variant="ghost" size="icon-sm" onClick={() => void handleReprocess(item)} disabled={item.status === 'PROCESSING'} aria-label={`重新处理 ${item.originalName}`} title="重新处理"><RotateCw className="size-3.5" /></Button><Button type="button" variant="ghost" size="icon-sm" onClick={() => setDeleting(item)} aria-label={`删除 ${item.originalName}`} title="删除" className="hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-3.5" /></Button></div></TableCell></TableRow>; })}
          </TableBody>
        </Table>
        {!loading && (!knowledgeBaseId || data?.items.length === 0) && <div className="flex flex-col items-center justify-center px-6 py-16 text-center"><span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"><FileText className="size-5" /></span><p className="mt-4 text-sm font-medium">{!knowledgeBaseId ? '还没有知识库' : keyword || status ? '没有匹配的文档' : '还没有文档'}</p><p className="mt-1 text-sm text-muted-foreground">{!knowledgeBaseId ? '请先前往知识库页面创建知识库' : keyword || status ? '请调整搜索或筛选条件' : '上传第一个文档开始构建知识库'}</p></div>}
        {!loading && data && data.totalPages > 1 && <div className="flex items-center justify-between border-t border-border px-4 py-3"><span className="text-xs text-muted-foreground">第 {data.page} / {data.totalPages} 页</span><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}><ChevronLeft className="size-3.5" />上一页</Button><Button type="button" variant="outline" size="sm" onClick={() => setPage((value) => Math.min(data.totalPages, value + 1))} disabled={page >= data.totalPages}>下一页<ChevronRight className="size-3.5" /></Button></div></div>}
      </Card>

      <Modal open={uploadOpen} title="上传文档" description={`上传到「${selectedKnowledgeBase?.name ?? ''}」，支持 PDF、DOCX、TXT、MD，单个文件最大 ${DocumentUploadLimits.DEFAULT_MAX_FILE_SIZE_MB} MB。`} onClose={() => { if (!uploading) { setUploadOpen(false); setSelectedFile(null); } }}>
        <form onSubmit={(event) => void handleUpload(event)} className="space-y-4">
          <Input ref={fileInputRef} type="file" accept={DocumentUploadLimits.ALLOWED_EXTENSIONS.join(',')} onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)} className="h-auto bg-muted/20 p-3 file:mr-3 file:rounded-md file:bg-primary file:px-3 file:text-primary-foreground" />
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setUploadOpen(false)} disabled={uploading}>取消</Button><Button type="submit" disabled={!selectedFile || uploading}>{uploading && <Loader2 className="size-4 animate-spin" />}上传</Button></div>
        </form>
      </Modal>

      <Modal open={detail !== null} title="文档详情" onClose={() => setDetail(null)}>
        {detail && <div className="space-y-4 text-sm">{detailLoading && <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" />正在刷新详情</div>}<DetailRow label="文件名" value={detail.originalName} /><DetailRow label="知识库" value={knowledgeBases.find((item) => item.id === detail.knowledgeBaseId)?.name ?? detail.knowledgeBaseId} /><DetailRow label="文件类型" value={`${detail.extension.toUpperCase()} · ${detail.mimeType}`} /><DetailRow label="文件大小" value={formatSize(detail.size)} /><DetailRow label="处理状态" value={`${STATUS_META[detail.status].label}${detail.task ? ` · ${detail.task.progress}%` : ''}`} /><DetailRow label="分块数量" value={String(detail.chunkCount ?? 0)} /><DetailRow label="上传时间" value={formatTime(detail.createdAt)} /><DetailRow label="更新时间" value={formatTime(detail.updatedAt)} />{detail.errorMessage && <DetailRow label="错误信息" value={detail.errorMessage} />}</div>}
      </Modal>

      <ConfirmDialog open={deleting !== null} title="删除文档" description={`确定删除「${deleting?.originalName ?? ''}」吗？文件及其记录将被永久删除，且无法恢复。`} loading={deleteLoading} onClose={() => setDeleting(null)} onConfirm={() => void handleDelete()} />
    </main>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return <div className="grid grid-cols-[5rem_1fr] gap-3 border-b border-border pb-3 last:border-0 last:pb-0"><span className="text-muted-foreground">{label}</span><span className="min-w-0 break-all">{value}</span></div>;
}

function formatSize(value: string): string {
  const bytes = Number(value);
  if (!Number.isFinite(bytes)) return value;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
