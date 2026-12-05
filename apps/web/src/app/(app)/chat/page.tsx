'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowUp,
  BookOpen,
  FileSearch,
  Library,
  ListChecks,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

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

const STAGE_NOTICE =
  '当前处于第二阶段（认证与知识库管理），RAG 检索与模型问答将在第 5 周接入。届时会先按知识库检索相关片段，再基于上下文回答，并附上文档、页码与原文引用。';

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    const content = input.trim();
    if (!content) return;

    setMessages((previous) => [
      ...previous,
      { id: crypto.randomUUID(), role: 'user', content },
      { id: crypto.randomUUID(), role: 'assistant', content: STAGE_NOTICE },
    ]);
    setInput('');
    inputRef.current?.focus();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      sendMessage();
    }
  };

  const handleSuggestion = (prompt: string) => {
    setInput(prompt);
    inputRef.current?.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 md:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MessageSquare className="size-4" />
          </span>
          <h1 className="truncate text-sm font-semibold">智能问答</h1>
          <Badge variant="secondary" className="hidden bg-amber-50 text-amber-700 sm:inline-flex">
            问答链路第 5 周接入
          </Badge>
        </div>
        <Link
          href="/knowledge-bases"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Library className="size-3.5" />
          知识库
        </Link>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-8">
          {messages.length === 0 ? (
            <div className="flex min-h-[52vh] flex-col items-center justify-center text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-cyan-500 text-white shadow-lg shadow-primary/20">
                <Sparkles className="size-6" />
              </span>
              <h2 className="mt-5 text-2xl font-semibold">今天想了解什么？</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                基于你的知识库进行检索与回答。当前为界面预览，问答能力将在第 5
                周接入，回答会附带可追溯的文档与页码引用。
              </p>

              <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Button
                      key={item.title}
                      type="button"
                      variant="outline"
                      onClick={() => handleSuggestion(item.prompt)}
                      className="group h-auto items-start justify-start rounded-xl px-4 py-3 text-left hover:border-primary/30 hover:bg-primary/[0.03]"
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
                    </Button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((message) =>
                message.role === 'user' ? (
                  <div key={message.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm leading-6 text-primary-foreground">
                      {message.content}
                    </div>
                  </div>
                ) : (
                  <div key={message.id} className="flex gap-3">
                    <Image
                      src="/icons/icon-192.png"
                      alt="AI"
                      width={32}
                      height={32}
                      className="mt-0.5 size-8 shrink-0 rounded-xl object-cover"
                    />
                    <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-border bg-muted/40 px-4 py-2.5 text-sm leading-6 text-foreground">
                      {message.content}
                    </div>
                  </div>
                ),
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-border bg-card/80 p-3 backdrop-blur md:p-4">
        <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl">
          <Card className="gap-0 rounded-2xl bg-background p-0 focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/10">
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="输入你的问题，按 Enter 发送..."
              className="max-h-40 min-h-[52px] resize-none border-0 bg-transparent px-4 py-3.5 leading-6 shadow-none focus-visible:ring-0"
            />
            <div className="flex items-center justify-between px-2 pb-2">
              <span className="px-2 text-[11px] text-muted-foreground">
                Enter 发送 · Shift + Enter 换行
              </span>
              <Button
                type="submit"
                size="icon-sm"
                disabled={!input.trim()}
                aria-label="发送"
              >
                <ArrowUp className="size-4" />
              </Button>
            </div>
          </Card>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            内容由 AI 生成，请核对引用来源 · 当前问答链路尚未接入
          </p>
        </form>
      </div>
    </div>
  );
}
