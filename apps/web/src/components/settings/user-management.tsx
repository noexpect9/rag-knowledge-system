'use client';

import type {
  CreateUserRequest,
  PaginatedResult,
  UpdateUserRequest,
  UserSummary,
} from '@rag/shared';
import { UserRole, UserRoleLabel } from '@rag/shared';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiGet, apiPatch, apiPost } from '@/lib/api';

const PAGE_SIZE = 8;

type FormState =
  | { mode: 'create' }
  | { mode: 'edit'; target: UserSummary }
  | null;

/** 管理员用户管理：复用 /users 接口，普通用户根本不会看到该组件 */
export function UserManagement() {
  const { user, refresh } = useAuth();
  const [page, setPage] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [data, setData] = useState<PaginatedResult<UserSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [formState, setFormState] = useState<FormState>(null);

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
        const result = await apiGet<PaginatedResult<UserSummary>>(
          `/users?${params.toString()}`,
        );
        if (!cancelled) setData(result);
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error ? loadError.message : '加载用户失败',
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

  const handleSaved = async (
    message: string,
    affectsCurrentUser: boolean,
  ) => {
    setFormState(null);
    setNotice(message);
    setPage(1);
    reload();
    if (affectsCurrentUser) {
      await refresh();
    }
  };

  return (
    <Card className="gap-0 overflow-hidden rounded-lg">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">用户管理</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            创建账号、调整角色或重置密码；所有操作均经管理员角色守卫校验。
          </p>
        </div>
        <Button type="button" onClick={() => setFormState({ mode: 'create' })}>
          <UserPlus className="size-4" />
          新建用户
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2 sm:max-w-sm">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
              placeholder="搜索姓名或邮箱"
              className="h-8 pl-8"
            />
          </div>
          <Button type="submit" variant="outline" size="sm">
            搜索
          </Button>
          {keyword && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                setKeyword('');
                setKeywordInput('');
                setPage(1);
              }}
              aria-label="清除搜索"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </form>
        <span className="ml-auto text-xs text-muted-foreground">
          共 {data?.total ?? 0} 个用户
        </span>
      </div>

      {notice && (
        <div className="mx-5 mt-3 rounded-md border border-success/30 bg-success/5 px-3 py-2 text-sm text-success">
          {notice}
        </div>
      )}

      {error && (
        <div className="mx-5 mt-3 flex items-start gap-2 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />
          <span className="flex-1 text-muted-foreground">{error}</span>
          <Button type="button" variant="ghost" size="icon-sm" onClick={() => setError(null)} aria-label="关闭错误提示">
            <X className="size-3.5" />
          </Button>
        </div>
      )}

      <Table className="min-w-[620px]">
        <TableHeader className="bg-muted/40">
          <TableRow>
            <TableHead className="px-5">用户</TableHead>
            <TableHead className="px-5">角色</TableHead>
            <TableHead className="w-44 px-5">创建时间</TableHead>
            <TableHead className="w-20 px-5 text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
            {loading &&
              Array.from({ length: 4 }).map((_, index) => (
                <TableRow key={`user-skeleton-${index}`}>
                  <TableCell className="px-5 py-4"><Skeleton className="h-4 w-48" /></TableCell>
                  <TableCell className="px-5 py-4"><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell className="px-5 py-4"><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell />
                </TableRow>
              ))}

            {!loading &&
              data?.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                        {item.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {item.name}
                          {item.id === user.id && (
                            <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                              我
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.email}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-5 py-3.5">
                    <RoleBadge role={item.role} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap px-5 py-3.5 text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString('zh-CN', {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                    })}
                  </TableCell>
                  <TableCell className="px-5 py-3.5">
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setFormState({ mode: 'edit', target: item })}
                        aria-label={`编辑用户 ${item.name}`}
                        title="编辑"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>

      {!loading && data?.items.length === 0 && (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <UserPlus className="size-5" />
          </span>
          <p className="mt-4 text-sm font-medium">没有匹配的用户</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {keyword ? '试试其他关键词' : '点击右上角创建第一个用户'}
          </p>
        </div>
      )}

      {!loading && data && data.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-sm">
          <span className="text-xs text-muted-foreground">
            第 {data.page} / {data.totalPages} 页
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
              <ChevronLeft className="size-3.5" />
              上一页
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setPage((current) => Math.min(data.totalPages, current + 1))} disabled={page >= data.totalPages}>
              下一页
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={formState !== null}
        title={formState?.mode === 'edit' ? '编辑用户' : '新建用户'}
        description={
          formState?.mode === 'edit'
            ? '修改姓名、角色或密码。留空密码表示不修改。'
            : '创建后的账号可直接登录；密码需至少 8 位并同时包含字母和数字。'
        }
        onClose={() => setFormState(null)}
      >
        {formState && (
          <UserForm
            initial={formState.mode === 'edit' ? formState.target : undefined}
            currentUserId={user.id}
            onCancel={() => setFormState(null)}
            onSaved={handleSaved}
          />
        )}
      </Modal>
    </Card>
  );
}

function RoleBadge({ role }: { role: UserRole }) {
  return (
    <Badge
      variant="secondary"
      className={role === 'ADMIN' ? 'bg-primary/10 text-primary' : undefined}
    >
      {UserRoleLabel[role]}
    </Badge>
  );
}

interface UserFormProps {
  initial?: UserSummary;
  currentUserId: string;
  onCancel: () => void;
  onSaved: (message: string, affectsCurrentUser: boolean) => Promise<void>;
}

function UserForm({
  initial,
  currentUserId,
  onCancel,
  onSaved,
}: UserFormProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState(initial?.name ?? '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(initial?.role ?? UserRole.USER);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSelf = initial?.id === currentUserId;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      if (initial) {
        const payload: UpdateUserRequest = { name: name.trim(), role };
        if (password) payload.password = password;
        const saved = await apiPatch<UserSummary>(
          `/users/${initial.id}`,
          payload,
        );
        await onSaved('用户信息已更新', saved.id === currentUserId);
      } else {
        const payload: CreateUserRequest = {
          email: email.trim(),
          name: name.trim(),
          password,
          role,
        };
        await apiPost<UserSummary>('/users', payload);
        await onSaved('用户创建成功', false);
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
      {!initial && (
        <div>
          <Label htmlFor="user-email" className="mb-1.5">
            邮箱 <span className="text-danger">*</span>
          </Label>
          <Input
            id="user-email"
            type="email"
            required
            autoFocus
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>
      )}

      <div>
        <Label htmlFor="user-name" className="mb-1.5">
          姓名 <span className="text-danger">*</span>
        </Label>
        <Input
          id="user-name"
          required
          autoFocus={Boolean(initial)}
          maxLength={50}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="例如：张三"
          className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </div>

      <div>
        <Label htmlFor="user-password" className="mb-1.5">
          密码 {!initial && <span className="text-danger">*</span>}
        </Label>
        <Input
          id="user-password"
          type="password"
          required={!initial}
          minLength={initial ? undefined : 8}
          maxLength={72}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder={initial ? '留空表示不修改密码' : '至少 8 位，包含字母和数字'}
          className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </div>

      <div>
        <Label htmlFor="user-role" className="mb-1.5">
          角色
        </Label>
        <Select
          value={role}
          disabled={isSelf}
          onValueChange={(value) => setRole(value as UserRole)}
        >
          <SelectTrigger id="user-role" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UserRole.USER}>{UserRoleLabel.USER}</SelectItem>
            <SelectItem value={UserRole.ADMIN}>{UserRoleLabel.ADMIN}</SelectItem>
          </SelectContent>
        </Select>
        {isSelf && (
          <p className="mt-1 text-[11px] text-muted-foreground">
            不能修改自己的角色，避免误操作导致失去管理员权限。
          </p>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          取消
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Plus className="size-3.5" />
          )}
          {initial ? '保存修改' : '创建用户'}
        </Button>
      </div>
    </form>
  );
}
