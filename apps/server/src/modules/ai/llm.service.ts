import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface StreamChunk {
  choices?: Array<{ delta?: { content?: string } }>;
}

/** 调用 OpenAI 兼容的 Chat Completions 接口并解析流式 SSE */
@Injectable()
export class LlmService {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  readonly model: string;

  constructor(config: ConfigService) {
    this.baseUrl = config.get<string>('app.llm.baseUrl') ?? '';
    this.apiKey = config.get<string>('app.llm.apiKey') ?? '';
    this.model = config.get<string>('app.llm.model') ?? 'deepseek-chat';
  }

  get isConfigured(): boolean {
    return Boolean(this.apiKey && this.baseUrl);
  }

  async *streamChat(messages: LlmMessage[]): AsyncGenerator<string> {
    if (!this.isConfigured) {
      throw new Error('未配置 LLM_API_KEY，无法调用大模型');
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: 0.2,
        stream: true,
      }),
      signal: AbortSignal.timeout(180_000),
    });

    if (!response.ok || !response.body) {
      const detail = await response.text().catch(() => '');
      throw new Error(
        `LLM 接口调用失败（HTTP ${response.status}）：${detail.slice(0, 300)}`,
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        try {
          const parsed = JSON.parse(data) as StreamChunk;
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch {
          // 忽略不完整的 SSE 行，继续读取后续数据
        }
      }
    }
  }
}
