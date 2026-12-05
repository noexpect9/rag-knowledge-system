import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import type {
  AuthUser,
  ChatRequest,
  ChatStreamEvent,
  Citation,
} from '@rag/shared';
import { UserRole } from '@rag/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { EmbeddingService } from '../ai/embedding.service';
import { LlmService, type LlmMessage } from '../ai/llm.service';

interface RetrievedRow {
  chunkId: string;
  content: string;
  page: number | null;
  documentId: string;
  documentName: string;
  score: number;
}

const SYSTEM_PROMPT = `你是具备当前会话记忆的知识库问答助手：
1. 当问题依赖文档事实时，优先使用检索资料，不编造事实、文件名或页码；确实引用了资料时，在结论后用 [1]、[2] 标注编号。
2. 当用户询问对话历史（如“我刚才问了什么”）、要求总结本次对话或进行普通交流时，直接依据对话历史回答，不要检索知识库，也不要强行引入资料。
3. 不要整段复述资料原文，用简洁的中文直接回答；能一句话说清就不要罗列。
4. 只有在检索资料确实不足时才说明“当前知识库没有检索到足够依据”。`;

const HISTORY_QUESTION_PATTERN =
  /(刚才|刚刚|之前|前面|上面|上述|上一个|上一条|前一个问题|我说过|我问过|聊过|说过什么|总结.{0,6}(对话|聊天|会话)|我们.{0,4}(聊|说))/;

const FOLLOW_UP_PATTERN =
  /^(那|这|它|他|她|该|上述|上面|刚才|继续|为什么|怎么|如何|还有|具体|再|能|可以|举例|详细)/;

@Injectable()
export class RagChatService {
  private readonly logger = new Logger(RagChatService.name);
  private readonly topK: number;
  private readonly scoreThreshold: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly embedding: EmbeddingService,
    private readonly llm: LlmService,
    config: ConfigService,
  ) {
    this.topK = config.get<number>('app.rag.topK') ?? 5;
    this.scoreThreshold = config.get<number>('app.rag.scoreThreshold') ?? 0.25;
  }

  async *stream(
    user: AuthUser,
    dto: ChatRequest,
  ): AsyncGenerator<ChatStreamEvent> {
    const conversation = await this.resolveConversation(user, dto);
    const question = dto.question.trim();

    const userMessage = await this.prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'USER',
        content: question,
      },
    });
    const assistantMessage = await this.prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'ASSISTANT',
        content: '',
      },
    });

    yield {
      type: 'meta',
      conversationId: conversation.id,
      userMessageId: userMessage.id,
      assistantMessageId: assistantMessage.id,
    };

    let answer = '';
    try {
      const history = await this.loadHistory(
        conversation.id,
        userMessage.id,
        assistantMessage.id,
      );
      const historyOnly = HISTORY_QUESTION_PATTERN.test(question);
      let citations: Citation[] = [];

      if (historyOnly) {
        const messages: LlmMessage[] = [
          { role: 'system', content: SYSTEM_PROMPT },
          ...history,
          { role: 'user', content: question },
        ];
        if (this.llm.isConfigured && history.length > 0) {
          for await (const token of this.llm.streamChat(messages)) {
            answer += token;
            yield { type: 'token', content: token };
          }
        } else {
          answer =
            history.length > 0
              ? this.buildHistoryFallback(history)
              : '这是我们本次对话的第一个问题，之前还没有问答记录。';
          yield { type: 'token', content: answer };
        }
      } else {
        const [questionVector] = await this.embedding.embed([
          this.buildRetrievalQuery(question, history),
        ]);
        if (!questionVector) throw new Error('问题向量生成失败');

        citations = await this.retrieve(
          user,
          conversation.knowledgeBaseId,
          questionVector,
          Math.min(dto.topK ?? this.topK, 3),
        );

        if (citations.length === 0) {
          answer =
            '当前知识库没有检索到足够依据来回答这个问题。请确认相关文档已上传并处理完成，或换一种问法。';
          yield { type: 'token', content: answer };
        } else {
          const messages = this.buildMessages(question, citations, history);
          if (this.llm.isConfigured) {
            try {
              for await (const token of this.llm.streamChat(messages)) {
                answer += token;
                yield { type: 'token', content: token };
              }
            } catch (error) {
              const message =
                error instanceof Error ? error.message : '模型调用失败';
              this.logger.warn(`LLM 生成失败，使用检索摘录兜底：${message}`);
              if (!answer) {
                answer = this.buildExtractiveAnswer(citations);
                yield { type: 'token', content: answer };
              }
              yield { type: 'error', message: `模型生成中断：${message}` };
            }
          } else {
            answer = this.buildExtractiveAnswer(citations);
            yield { type: 'token', content: answer };
          }
        }

        // 只保留模型回答中真正引用到的来源，避免每次回答都附带整库内容
        citations = this.onlyCited(citations, answer);
      }

      yield { type: 'sources', citations };
      await this.saveAnswer(
        assistantMessage.id,
        conversation.id,
        answer,
        citations,
      );
      yield { type: 'done', conversationId: conversation.id };
    } catch (error) {
      const message = error instanceof Error ? error.message : '问答处理失败';
      this.logger.error(`问答失败：${message}`);
      await this.prisma.chatMessage
        .update({
          where: { id: assistantMessage.id },
          data: { content: `回答失败：${message}` },
        })
        .catch(() => undefined);
      yield { type: 'error', message };
    }
  }

  private async retrieve(
    user: AuthUser,
    knowledgeBaseId: string | null,
    vector: number[],
    topK: number,
  ): Promise<Citation[]> {
    const literal = `[${vector.join(',')}]`;
    const cases = knowledgeBaseId
      ? Prisma.sql`c."knowledge_base_id" = ${knowledgeBaseId}::uuid`
      : Prisma.sql`kb."owner_id" = ${user.id}::uuid`;
    const rows = await this.prisma.$queryRaw<RetrievedRow[]>(Prisma.sql`
      SELECT
        c."id" AS "chunkId",
        c."content" AS "content",
        c."page" AS "page",
        c."document_id" AS "documentId",
        d."original_name" AS "documentName",
        kb."name" AS "knowledgeBaseName",
        1 - (c."embedding" <=> ${literal}::vector) AS "score"
      FROM "document_chunks" c
      JOIN "documents" d ON d."id" = c."document_id"
      JOIN "knowledge_bases" kb ON kb."id" = c."knowledge_base_id"
      WHERE ${cases}
        AND c."embedding" IS NOT NULL
      ORDER BY c."embedding" <=> ${literal}::vector
      LIMIT ${topK}
    `);

    const threshold = this.embedding.isMock ? 0 : this.scoreThreshold;
    return rows
      .map((row) => ({
        chunkId: row.chunkId,
        documentId: row.documentId,
        documentName: row.documentName,
        page: row.page,
        quote: row.content,
        score: Number(row.score),
      }))
      .filter((citation) => citation.score >= threshold);
  }

  private async resolveConversation(
    user: AuthUser,
    dto: ChatRequest,
  ): Promise<{ id: string; knowledgeBaseId: string | null }> {
    if (dto.conversationId) {
      const conversation = await this.prisma.conversation.findUnique({
        where: { id: dto.conversationId },
        select: { id: true, userId: true, knowledgeBaseId: true },
      });
      if (!conversation) {
        throw new NotFoundException('会话不存在');
      }
      if (conversation.userId !== user.id) {
        throw new ForbiddenException('无权使用该会话');
      }
      if (
        dto.knowledgeBaseId &&
        conversation.knowledgeBaseId !== dto.knowledgeBaseId
      ) {
        throw new BadRequestException('会话与知识库不匹配');
      }
      return conversation;
    }

    if (dto.knowledgeBaseId) {
      await this.assertKnowledgeBase(user, dto.knowledgeBaseId);
    }
    return this.prisma.conversation.create({
      data: {
        userId: user.id,
        knowledgeBaseId: dto.knowledgeBaseId ?? null,
        title: dto.question.slice(0, 40),
      },
      select: { id: true, knowledgeBaseId: true },
    });
  }

  private async assertKnowledgeBase(
    user: AuthUser,
    knowledgeBaseId: string,
  ): Promise<void> {
    const knowledgeBase = await this.prisma.knowledgeBase.findUnique({
      where: { id: knowledgeBaseId },
      select: { ownerId: true },
    });
    if (!knowledgeBase) {
      throw new NotFoundException('知识库不存在');
    }
    if (knowledgeBase.ownerId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('无权访问该知识库');
    }
  }

  private async loadHistory(
    conversationId: string,
    currentUserMessageId: string,
    currentAssistantMessageId: string,
  ): Promise<LlmMessage[]> {
    const messages = await this.prisma.chatMessage.findMany({
      where: {
        conversationId,
        id: { notIn: [currentUserMessageId, currentAssistantMessageId] },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { role: true, content: true },
    });
    return messages
      .reverse()
      .filter((message) => message.content.trim().length > 0)
      .map((message) => ({
        role: message.role === 'USER' ? 'user' : 'assistant',
        content: message.content.slice(0, 1200),
      }));
  }

  /** 追问改写：短问题或指代词开头的追问，把上一轮问题一起用于检索 */
  private buildRetrievalQuery(question: string, history: LlmMessage[]): string {
    const lastUserQuestion = [...history]
      .reverse()
      .find((message) => message.role === 'user')?.content;
    const isFollowUp =
      question.length <= 15 || FOLLOW_UP_PATTERN.test(question);
    return lastUserQuestion && isFollowUp
      ? `${lastUserQuestion.slice(0, 300)}\n${question}`
      : question;
  }

  /** 仅保留回答中 [n] 实际引用过的来源 */
  private onlyCited(citations: Citation[], answer: string): Citation[] {
    const used = new Set<number>();
    for (const match of answer.matchAll(/\[(\d+)\]/g)) {
      used.add(Number.parseInt(match[1], 10));
    }
    return citations.filter((_, index) => used.has(index + 1));
  }

  private buildHistoryFallback(history: LlmMessage[]): string {
    const questions = history
      .filter((message) => message.role === 'user')
      .map((message) => `- ${message.content.slice(0, 120)}`);
    return questions.length > 0
      ? `本次对话中你先后问过：\n${questions.join('\n')}`
      : '本次对话暂时没有可回顾的内容。';
  }

  private buildMessages(
    question: string,
    citations: Citation[],
    history: LlmMessage[],
  ): LlmMessage[] {
    let budget = 6000;
    const contextParts: string[] = [];
    citations.forEach((citation, index) => {
      const label = `[${index + 1}] 《${citation.documentName}》${
        citation.page ? `第 ${citation.page} 页` : ''
      }`;
      const quote = citation.quote.slice(0, Math.min(1200, budget));
      budget -= quote.length;
      if (quote.length > 0) {
        contextParts.push(`${label}\n${quote}`);
      }
    });

    const userContent = `检索资料：\n\n${contextParts.join(
      '\n\n---\n\n',
    )}\n\n问题：${question}`;

    return [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
      { role: 'user', content: userContent },
    ];
  }

  private buildExtractiveAnswer(citations: Citation[]): string {
    const lines = citations.slice(0, 5).map((citation, index) => {
      const location = citation.page ? `第 ${citation.page} 页` : '正文';
      return `[${index + 1}] 《${citation.documentName}》（${location}）：${citation.quote.slice(0, 220)}`;
    });
    return `根据知识库中检索到的资料，可以找到以下依据：\n\n${lines.join(
      '\n\n',
    )}\n\n当前未配置大模型 API，以上为检索片段摘录；配置 LLM_API_KEY 后可生成完整的归纳回答。`;
  }

  private async saveAnswer(
    messageId: string,
    conversationId: string,
    content: string,
    citations: Citation[],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.chatMessage.update({
        where: { id: messageId },
        data: { content: content || '（未生成内容）' },
      });
      if (citations.length > 0) {
        await tx.messageCitation.createMany({
          data: citations.map((citation) => ({
            messageId,
            chunkId: citation.chunkId,
            documentId: citation.documentId,
            score: citation.score,
            quote: citation.quote.slice(0, 1000),
            page: citation.page,
          })),
        });
      }
      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });
    });
  }
}
