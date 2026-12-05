import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';

interface EmbeddingResponse {
  data: Array<{ embedding: number[]; index: number }>;
}

/**
 * 调用 OpenAI 兼容接口生成向量。
 * 未配置 API Key 时使用确定性的本地哈希向量，仅用于离线开发/演示，
 * 不具备真实语义检索能力；生产环境必须配置 EMBEDDING_API_KEY。
 */
@Injectable()
export class EmbeddingService {
  private readonly logger = new Logger(EmbeddingService.name);
  readonly dimension: number;
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly model: string;

  constructor(config: ConfigService) {
    this.dimension = config.get<number>('app.embedding.dimension') ?? 1024;
    this.baseUrl = config.get<string>('app.embedding.baseUrl') ?? '';
    this.apiKey = config.get<string>('app.embedding.apiKey') ?? '';
    this.model =
      config.get<string>('app.embedding.model') ?? 'text-embedding-v3';
    if (!this.apiKey) {
      this.logger.warn(
        '未配置 EMBEDDING_API_KEY，当前使用本地哈希向量，仅用于离线演示',
      );
    }
  }

  get isMock(): boolean {
    return !this.apiKey;
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    if (this.isMock) {
      return texts.map((text) => this.mockEmbedding(text));
    }

    const vectors: number[][] = [];
    // 通义 text-embedding-v3 单次批量上限为 10，按 10 条分批调用
    for (let start = 0; start < texts.length; start += 10) {
      const batch = texts.slice(start, start + 10);
      const response = await fetch(`${this.baseUrl}/embeddings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          input: batch,
          dimensions: this.dimension,
          encoding_format: 'float',
        }),
        signal: AbortSignal.timeout(60_000),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(
          `Embedding 接口调用失败（HTTP ${response.status}）：${detail.slice(0, 300)}`,
        );
      }

      const payload = (await response.json()) as EmbeddingResponse;
      const sorted = [...payload.data].sort((a, b) => a.index - b.index);
      for (const item of sorted) {
        if (item.embedding.length !== this.dimension) {
          throw new Error(
            `Embedding 维度不一致：期望 ${this.dimension}，实际 ${item.embedding.length}`,
          );
        }
        vectors.push(item.embedding);
      }
    }

    if (vectors.length !== texts.length) {
      throw new Error('Embedding 接口返回的向量数量与输入不一致');
    }
    return vectors;
  }

  /** 字符二元组哈希向量：同一文本稳定，便于无 Key 时跑通入库/检索链路 */
  private mockEmbedding(text: string): number[] {
    const vector = new Array<number>(this.dimension).fill(0);
    const normalized = text.toLowerCase().replace(/\s+/g, '');
    const tokens: string[] = [];
    for (let index = 0; index < normalized.length - 1; index += 1) {
      tokens.push(normalized.slice(index, index + 2));
    }
    for (const token of tokens) {
      const digest = createHash('sha256').update(token).digest();
      const position = digest.readUInt32BE(0) % this.dimension;
      const sign = digest[4] % 2 === 0 ? 1 : -1;
      vector[position] += sign;
    }
    const norm = Math.sqrt(
      vector.reduce((sum, value) => sum + value * value, 0),
    );
    if (norm === 0) vector[0] = 1;
    return vector.map((value) => value / (norm || 1));
  }
}
