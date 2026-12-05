import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, TaskStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { relative, resolve, sep } from 'node:path';
import { PrismaService } from '../../prisma/prisma.service';
import { EmbeddingService } from '../ai/embedding.service';
import { chunkSections } from './chunker';
import { parseDocument } from './document-parser';

const EMBED_BATCH_SIZE = 10;

/**
 * 文档处理流水线：解析 -> 清洗 -> 分块 -> Embedding -> 写入 pgvector。
 * 使用进程内串行队列避免大文件并发压垮内存；服务重启后会恢复未完成任务。
 */
@Injectable()
export class DocumentProcessingService implements OnModuleInit {
  private readonly logger = new Logger(DocumentProcessingService.name);
  private readonly uploadDir: string;
  private readonly chunkSize: number;
  private readonly chunkOverlap: number;
  private readonly pending: string[] = [];
  private readonly queued = new Set<string>();
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly embedding: EmbeddingService,
    config: ConfigService,
  ) {
    this.uploadDir = config.getOrThrow<string>('app.upload.dir');
    this.chunkSize = config.get<number>('app.rag.chunkSize') ?? 800;
    this.chunkOverlap = config.get<number>('app.rag.chunkOverlap') ?? 120;
  }

  async onModuleInit(): Promise<void> {
    const unfinished = await this.prisma.documentTask.findMany({
      where: {
        status: { in: [TaskStatus.PENDING, TaskStatus.PROCESSING] },
      },
      select: { documentId: true },
      distinct: ['documentId'],
    });
    for (const task of unfinished) {
      await this.enqueue(task.documentId);
    }
    if (unfinished.length > 0) {
      this.logger.log(`恢复 ${unfinished.length} 个未完成的文档任务`);
    }
  }

  /** 创建任务并加入队列；同一文档不会重复排队 */
  async enqueue(documentId: string): Promise<void> {
    await this.prisma.documentTask.create({
      data: { documentId, status: TaskStatus.PENDING },
    });
    this.enqueueInternal(documentId);
  }

  async latestTask(documentId: string) {
    return this.prisma.documentTask.findFirst({
      where: { documentId },
      orderBy: { createdAt: 'desc' },
    });
  }

  private enqueueInternal(documentId: string): void {
    if (this.queued.has(documentId)) return;
    this.queued.add(documentId);
    this.pending.push(documentId);
    void this.drain();
  }

  private async drain(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      while (this.pending.length > 0) {
        const documentId = this.pending.shift();
        if (!documentId) continue;
        try {
          await this.process(documentId);
        } finally {
          this.queued.delete(documentId);
        }
      }
    } finally {
      this.running = false;
    }
  }

  private async process(documentId: string): Promise<void> {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
    });
    if (!document) return;

    const task =
      (await this.prisma.documentTask.findFirst({
        where: {
          documentId,
          status: { in: [TaskStatus.PENDING, TaskStatus.PROCESSING] },
        },
        orderBy: { createdAt: 'desc' },
      })) ??
      (await this.prisma.documentTask.create({
        data: { documentId, status: TaskStatus.PENDING },
      }));

    await this.prisma.document.update({
      where: { id: documentId },
      data: { status: 'PROCESSING', errorMessage: null },
    });
    await this.prisma.documentTask.update({
      where: { id: task.id },
      data: {
        status: TaskStatus.PROCESSING,
        progress: 5,
        attempts: { increment: 1 },
        startedAt: new Date(),
        errorMessage: null,
      },
    });

    try {
      const filePath = this.resolveStoragePath(document.storagePath);
      const sections = await parseDocument(filePath, document.extension);
      const cleaned = sections
        .map((section) => ({
          page: section.page,
          text: section.text.trim(),
        }))
        .filter((section) => section.text.length > 0);
      if (cleaned.length === 0) {
        throw new Error('未能从文档中提取到文本，可能是扫描版 PDF 或空文件');
      }

      const chunks = chunkSections(cleaned, {
        chunkSize: this.chunkSize,
        overlap: this.chunkOverlap,
      });
      if (chunks.length === 0) {
        throw new Error('文档分块结果为空，请检查文档内容');
      }

      await this.prisma.documentChunk.deleteMany({ where: { documentId } });

      for (let start = 0; start < chunks.length; start += EMBED_BATCH_SIZE) {
        const batch = chunks.slice(start, start + EMBED_BATCH_SIZE);
        const vectors = await this.embedding.embed(
          batch.map((chunk) => chunk.content),
        );

        await this.prisma.$transaction(
          batch.map((chunk, offset) =>
            this.insertChunk(
              document.id,
              document.knowledgeBaseId,
              chunk,
              vectors[offset],
            ),
          ),
        );

        const processed = Math.min(start + batch.length, chunks.length);
        const progress = 10 + Math.round((processed / chunks.length) * 85);
        await this.prisma.documentTask.update({
          where: { id: task.id },
          data: { progress },
        });
      }

      await this.prisma.document.update({
        where: { id: documentId },
        data: { status: 'COMPLETED', errorMessage: null },
      });
      await this.prisma.documentTask.update({
        where: { id: task.id },
        data: {
          status: TaskStatus.COMPLETED,
          progress: 100,
          finishedAt: new Date(),
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '文档处理失败';
      this.logger.error(`文档 ${documentId} 处理失败：${message}`);
      await this.prisma.document.update({
        where: { id: documentId },
        data: { status: 'FAILED', errorMessage: message.slice(0, 1000) },
      });
      await this.prisma.documentTask.update({
        where: { id: task.id },
        data: {
          status: TaskStatus.FAILED,
          errorMessage: message.slice(0, 1000),
          progress: 0,
          finishedAt: new Date(),
        },
      });
    }
  }

  private insertChunk(
    documentId: string,
    knowledgeBaseId: string,
    chunk: { index: number; content: string; page: number | null },
    embedding: number[],
  ): Prisma.PrismaPromise<number> {
    const vector = `[${embedding.join(',')}]`;
    const metadata = JSON.stringify({ page: chunk.page });
    return this.prisma.$executeRaw`
      INSERT INTO "document_chunks"
        ("id", "document_id", "knowledge_base_id", "chunk_index", "content", "page", "metadata", "embedding", "created_at")
      VALUES
        (${randomUUID()}::uuid, ${documentId}::uuid, ${knowledgeBaseId}::uuid,
         ${chunk.index}, ${chunk.content}, ${chunk.page}, ${metadata}::jsonb,
         ${vector}::vector, now())
    `;
  }

  private resolveStoragePath(storagePath: string): string {
    const resolved = resolve(this.uploadDir, storagePath);
    const relativePath = relative(this.uploadDir, resolved);
    if (relativePath.startsWith(`..${sep}`) || relativePath === '..') {
      throw new Error('文档存储路径不合法');
    }
    return resolved;
  }
}
