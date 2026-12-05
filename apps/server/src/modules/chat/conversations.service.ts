import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  AuthUser,
  Citation,
  ConversationDetail,
  ConversationSummary,
  PaginatedResult,
} from '@rag/shared';
import { UserRole } from '@rag/shared';
import {
  resolvePagination,
  toPaginatedResult,
} from '../../common/utils/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import type { ConversationListQueryDto } from './dto/conversation-list-query.dto';
import type { CreateConversationDto } from './dto/create-conversation.dto';

type ConversationWithMeta = Prisma.ConversationGetPayload<{
  include: {
    _count: { select: { messages: true } };
    knowledgeBase: { select: { name: true } };
  };
}>;

function toSummary(model: ConversationWithMeta): ConversationSummary {
  return {
    id: model.id,
    knowledgeBaseId: model.knowledgeBaseId,
    knowledgeBaseName: model.knowledgeBase?.name ?? '全部知识库',
    title: model.title,
    messageCount: model._count.messages,
    createdAt: model.createdAt.toISOString(),
    updatedAt: model.updatedAt.toISOString(),
  };
}

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    user: AuthUser,
    query: ConversationListQueryDto,
  ): Promise<PaginatedResult<ConversationSummary>> {
    const { page, pageSize, skip, take } = resolvePagination(query);
    const where: Prisma.ConversationWhereInput = { userId: user.id };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.conversation.count({ where }),
      this.prisma.conversation.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take,
        include: {
          _count: { select: { messages: true } },
          knowledgeBase: { select: { name: true } },
        },
      }),
    ]);
    return toPaginatedResult(rows.map(toSummary), total, page, pageSize);
  }

  async create(
    user: AuthUser,
    dto: CreateConversationDto,
  ): Promise<ConversationSummary> {
    if (dto.knowledgeBaseId) {
      await this.assertKnowledgeBase(user, dto.knowledgeBaseId);
    }
    const created = await this.prisma.conversation.create({
      data: {
        userId: user.id,
        knowledgeBaseId: dto.knowledgeBaseId ?? null,
        title: dto.title ?? '新的对话',
      },
      include: {
        _count: { select: { messages: true } },
        knowledgeBase: { select: { name: true } },
      },
    });
    return toSummary(created);
  }

  async findOne(user: AuthUser, id: string): Promise<ConversationDetail> {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: {
        _count: { select: { messages: true } },
        knowledgeBase: { select: { name: true } },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            citations: {
              include: {
                document: { select: { originalName: true } },
              },
            },
            feedback: { select: { rating: true, reason: true } },
          },
        },
      },
    });
    if (!conversation) {
      throw new NotFoundException('会话不存在');
    }
    if (conversation.userId !== user.id) {
      throw new ForbiddenException('无权访问该会话');
    }

    return {
      ...toSummary(conversation),
      messages: conversation.messages.map((message) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        createdAt: message.createdAt.toISOString(),
        citations: message.citations.map<Citation>((citation) => ({
          id: citation.id,
          chunkId: citation.chunkId,
          documentId: citation.documentId,
          documentName: citation.document.originalName,
          page: citation.page,
          quote: citation.quote,
          score: citation.score,
        })),
        feedback: message.feedback
          ? {
              rating: message.feedback.rating,
              reason: message.feedback.reason,
            }
          : null,
      })),
    };
  }

  async remove(user: AuthUser, id: string): Promise<{ success: boolean }> {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!conversation) {
      throw new NotFoundException('会话不存在');
    }
    if (conversation.userId !== user.id) {
      throw new ForbiddenException('无权删除该会话');
    }
    await this.prisma.conversation.delete({ where: { id } });
    return { success: true };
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
}
