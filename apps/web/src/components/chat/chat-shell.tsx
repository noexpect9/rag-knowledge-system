'use client';

import type {
  Citation,
  ConversationDetail,
  KnowledgeBase,
  PaginatedResult,
} from '@rag/shared';
import {
  ArrowUp,
  BookOpen,
  Bot,
  FileSearch,
  Library,
  ListChecks,
  Loader2,
  MessageSquare,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { apiGet, apiPost, streamChat } from '@/lib/api';
import { cn } from '@/lib/utils';

interface UiMessage {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  citations: Citation[];
  pending?: boolean;
  feedback?: { rating: number } | null;
}

const ALL_KNOWLEDGE_BASES = 'all';

const SUGGESTIONS = [
  {
    icon: FileSearch,
    title: '总结知识库内容',
    prompt: '请总结这个知识库里最重要的三个主题。',
  },
  {
    icon: ListChecks,
    title: '提取关键结论',
    prompt: '帮我提取文档中的关键结论，并标注来源。',
  },
  {
    icon: BookOpen,
    title: '对比多份资料',
    prompt: '对比不同文档中对同一问题的说法。',
  },
  {
    icon: Sparkles,
    title: '基于资料提问',
    prompt: '根据知识库回答：这个系统的核心流程是什么？',
  },
];

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function ChatShell() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedId = searchParams.get('c');
  const conversationId = requestedId && isUuid(requestedId) ? requestedId : null;

  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [knowledgeBaseId, setKnowledgeBaseId] = useState(ALL_KNOWLEDGE_BASES);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const streamingRef = useRef(false);
  const loadedIdRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void apiGet<PaginatedResult<KnowledgeBase>>(
      '/knowledge-bases?page=1&pageSize=100',
    )
      .then((result) => {
        if (cancelled) return;
        setKnowledgeBases(result.items);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : '加载知识库失败',
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!conversationId) {
      loadedIdRef.current = null;
      if (!streamingRef.current) setMessages([]);
      return;
    }
    if (loadedIdRef.current === conversationId || streamingRef.current) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    void apiGet<ConversationDetail>(`/conversations/${conversationId}`)
      .then((detail) => {
        if (cancelled) return;
        loadedIdRef.current = detail.id;
        setKnowledgeBaseId(detail.knowledgeBaseId ?? ALL_KNOWLEDGE_BASES);
        setMessages(
          detail.messages.map((message) => ({
            id: message.id,
            role: message.role,
            content: message.content,
            citations: message.citations,
            feedback: message.feedback,
          })),
        );
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error ? loadError.message : '加载会话失败',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const notifyConversationsChanged = () => {
    window.dispatchEvent(new Event('conversations:changed'));
  };

  const sendMessage = async () => {
    const question = input.trim();
    if (!question || !knowledgeBaseId || streaming) return;

    setInput('');
    setError(null);
    streamingRef.current = true;
    setStreaming(true);

    const tempUserId = `temp-user-${Date.now()}`;
    const tempAssistantId = `temp-assistant-${Date.now()}`;
    setMessages((previous) => [
      ...previous,
      {
        id: tempUserId,
        role: 'USER',
        content: question,
        citations: [],
      },
      {
        id: tempAssistantId,
        role: 'ASSISTANT',
        content: '',
        citations: [],
        pending: true,
      },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    let activeConversationId = conversationId;
    let activeAssistantId = tempAssistantId;
    let answer = '';
    let citations: Citation[] = [];

    try {
      await streamChat(
        {
          conversationId: conversationId ?? undefined,
          knowledgeBaseId:
            knowledgeBaseId === ALL_KNOWLEDGE_BASES
              ? undefined
              : knowledgeBaseId,
          question,
        },
        (event) => {
          if (event.type === 'meta') {
            activeConversationId = event.conversationId;
            activeAssistantId = event.assistantMessageId;
            setMessages((previous) =>
              previous.map((message) => {
                if (message.id === tempUserId) {
                  return { ...message, id: event.userMessageId };
                }
                if (message.id === tempAssistantId) {
                  return { ...message, id: event.assistantMessageId };
                }
                return message;
              }),
            );
          } else if (event.type === 'sources') {
            citations = event.citations;
            setMessages((previous) =>
              previous.map((message) =>
                message.id === activeAssistantId
                  ? { ...message, citations: event.citations }
                  : message,
              ),
            );
          } else if (event.type === 'token') {
            answer += event.content;
            setMessages((previous) =>
              previous.map((message) =>
                message.id === activeAssistantId
                  ? { ...message, content: answer, pending: false }
                  : message,
              ),
            );
          } else if (event.type === 'error') {
            setError(event.message);
          }
        },
        controller.signal,
      );

      if (activeConversationId) {
        loadedIdRef.current = activeConversationId;
        setMessages((previous) =>
          previous.map((message) =>
            message.role === 'ASSISTANT' && message.pending
              ? { ...message, pending: false, citations }
              : message,
          ),
        );
        router.replace(`/chat?c=${activeConversationId}`, { scroll: false });
      }
    } catch (sendError) {
      if ((sendError as Error).name !== 'AbortError') {
        const message =
          sendError instanceof Error ? sendError.message : '问答失败';
        setError(message);
        setMessages((previous) =>
          previous.map((item) =>
            item.role === 'ASSISTANT' && item.pending
              ? {
                  ...item,
                  pending: false,
                  content: item.content || `回答失败：${message}`,
                }
              : item,
          ),
        );
      }
    } finally {
      streamingRef.current = false;
      setStreaming(false);
      abortRef.current = null;
      notifyConversationsChanged();
    }
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    streamingRef.current = false;
    setStreaming(false);
  };

  const submitFeedback = async (messageId: string, rating: 1 | -1) => {
    try {
      await apiPost('/feedback', { messageId, rating });
      setMessages((previous) =>
        previous.map((message) =>
          message.id === messageId
            ? { ...message, feedback: { rating } }
            : message,
        ),
      );
    } catch (feedbackError) {
      setError(
        feedbackError instanceof Error ? feedbackError.message : '反馈提交失败',
      );
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void sendMessage();
    }
  };

  const fillSuggestion = (prompt: string) => {
    setInput(prompt);
    inputRef.current?.focus();
  };

  const currentKnowledgeBase =
    knowledgeBaseId === ALL_KNOWLEDGE_BASES
      ? { name: '全部知识库' }
      : knowledgeBases.find((item) => item.id === knowledgeBaseId);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-white/50 px-4 backdrop-blur-xl md:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20">
            <MessageSquare className="size-4" />
          </span>
          <h1 className="truncate text-sm font-semibold">智能问答</h1>
          <span className="hidden rounded-full border border-blue-100 bg-blue-50/70 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-blue-500 md:inline">
            RAG Engine
          </span>
          {currentKnowledgeBase && (
            <Badge variant="secondary" className="hidden max-w-48 sm:flex">
              <Library className="size-3" />
              <span className="truncate">{currentKnowledgeBase.name}</span>
            </Badge>
          )}
        </div>

        {conversationId ? (
          <Button
            variant="outline"
            size="sm"
            asChild
            className="shrink-0 text-xs"
          >
            <Link href="/chat">新建对话</Link>
          </Button>
        ) : (
          <Select
            value={knowledgeBaseId}
            onValueChange={setKnowledgeBaseId}
            disabled={knowledgeBases.length === 0}
          >
            <SelectTrigger size="sm" className="w-44 shrink-0 text-xs">
              <SelectValue placeholder="选择知识库" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_KNOWLEDGE_BASES}>
                全部知识库
              </SelectItem>
              {knowledgeBases.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              正在加载会话...
            </div>
          ) : knowledgeBases.length === 0 ? (
            <div className="flex min-h-[52vh] flex-col items-center justify-center text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Library className="size-6" />
              </span>
              <h2 className="mt-4 text-lg font-semibold">还没有知识库</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                先创建知识库并上传文档，才能开始问答。
              </p>
              <Button asChild className="mt-4">
                <Link href="/knowledge-bases">去创建知识库</Link>
              </Button>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-[52vh] flex-col items-center justify-center text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 via-sky-500 to-cyan-400 text-white shadow-xl shadow-blue-500/25">
                <Sparkles className="size-6" />
              </span>
              <h2 className="mt-6 text-2xl font-semibold tracking-tight md:text-[2rem]">今天想了解什么？</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                基于「{currentKnowledgeBase?.name ?? '知识库'}」进行检索与回答，
                回答会附带可追溯的文档、页码与原文引用。
              </p>

              <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => fillSuggestion(item.prompt)}
                      className="group flex items-start gap-3 rounded-2xl border border-border/70 bg-white/70 px-4 py-3.5 text-left shadow-sm backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5"
                    >
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                        <Icon className="size-3.5" />
                      </span>
                      <span>
                        <span className="block text-sm font-medium">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                          {item.prompt}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message) =>
                message.role === 'USER' ? (
                  <div key={message.id} className="flex justify-end gap-3">
                    <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-gradient-to-br from-blue-600 to-cyan-500 px-4 py-2.5 text-sm leading-6 whitespace-pre-wrap text-white shadow-md shadow-blue-500/15">
                      {message.content}
                    </div>
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                      <UserRound className="size-4" />
                    </span>
                  </div>
                ) : (
                  <div key={message.id} className="flex gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-500 text-white shadow-sm">
                      <Bot className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="pt-1 text-sm leading-7 whitespace-pre-wrap text-foreground">
                        {message.content}
                        {message.pending && !message.content && (
                          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <Loader2 className="size-3.5 animate-spin" />
                            正在检索并生成回答...
                          </span>
                        )}
                      </div>

                      {message.citations.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-muted-foreground">
                            引用
                          </span>
                          {message.citations.slice(0, 3).map((citation, index) => (
                            <details
                              key={`${citation.chunkId}-${index}`}
                              className="group relative"
                            >
                              <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-border/80 bg-white px-2 py-1 text-[11px] text-muted-foreground shadow-sm transition-colors hover:border-primary/30 hover:text-foreground [&::-webkit-details-marker]:hidden">
                                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                                  {index + 1}
                                </span>
                                <span className="max-w-44 truncate">
                                  {citation.documentName}
                                </span>
                                {citation.page && (
                                  <span className="text-muted-foreground/60">
                                    P{citation.page}
                                  </span>
                                )}
                                <span className="text-[10px] text-muted-foreground/50">
                                  {(citation.score * 100).toFixed(0)}%
                                </span>
                              </summary>
                              <div className="absolute left-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-4rem)] rounded-xl border border-border/80 bg-white p-3 text-xs shadow-xl">
                                <p className="mb-1 font-medium text-foreground">
                                  {citation.documentName}
                                  {citation.page ? ` · 第 ${citation.page} 页` : ''}
                                </p>
                                <p className="leading-5 text-muted-foreground">
                                  {citation.quote}
                                </p>
                              </div>
                            </details>
                          ))}
                        </div>
                      )}

                      {!message.pending && !message.id.startsWith('temp-') && (
                        <div className="mt-1.5 flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="回答有帮助"
                            className={cn(
                              'text-muted-foreground',
                              message.feedback?.rating === 1 && 'text-success',
                            )}
                            onClick={() =>
                              void submitFeedback(message.id, 1)
                            }
                          >
                            <ThumbsUp className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="回答没帮助"
                            className={cn(
                              'text-muted-foreground',
                              message.feedback?.rating === -1 &&
                                'text-destructive',
                            )}
                            onClick={() =>
                              void submitFeedback(message.id, -1)
                            }
                          >
                            <ThumbsDown className="size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ),
              )}
              <div ref={bottomRef} />
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-border bg-card/80 p-3 backdrop-blur md:p-4">
        <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl">
          <div className="rounded-2xl border border-border/80 bg-white shadow-[0_12px_36px_-18px_rgba(15,23,42,0.25)] transition-shadow focus-within:border-primary/30 focus-within:ring-4 focus-within:ring-primary/5">
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={!knowledgeBaseId || loading}
              placeholder={
                knowledgeBaseId
                  ? '输入你的问题，按 Enter 发送...'
                  : '请先选择或创建知识库'
              }
              className="max-h-40 min-h-[52px] resize-none border-0 bg-transparent px-4 py-3.5 text-sm leading-6 shadow-none focus-visible:ring-0"
            />
            <div className="flex items-center justify-between px-2 pb-2">
              <span className="px-2 text-[11px] text-muted-foreground">
                Enter 发送 · Shift + Enter 换行
              </span>
              {streaming ? (
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={stopStreaming}
                  aria-label="停止生成"
                >
                  <Square className="size-3.5" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="icon"
                  disabled={!input.trim() || !knowledgeBaseId}
                  aria-label="发送"
                  className="rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20 hover:opacity-90"
                >
                  <ArrowUp className="size-4" />
                </Button>
              )}
            </div>
          </div>
          <p className="mt-2.5 text-center text-[11px] text-muted-foreground/80">
            回答由 AI 生成，请核对引用来源 · 检索范围仅限当前知识库
          </p>
        </form>
      </div>
    </div>
  );
}
