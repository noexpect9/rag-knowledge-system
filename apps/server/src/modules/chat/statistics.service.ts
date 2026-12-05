import { Injectable } from '@nestjs/common';
import type { AuthUser, StatisticsOverview } from '@rag/shared';
import { DocumentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StatisticsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(user: AuthUser): Promise<StatisticsOverview> {
    const ownerFilter = { knowledgeBase: { ownerId: user.id } };

    const [
      knowledgeBases,
      documents,
      chunks,
      conversations,
      messages,
      processing,
      failed,
      completed,
    ] = await Promise.all([
      this.prisma.knowledgeBase.count({ where: { ownerId: user.id } }),
      this.prisma.document.count({ where: ownerFilter }),
      this.prisma.documentChunk.count({ where: ownerFilter }),
      this.prisma.conversation.count({ where: { userId: user.id } }),
      this.prisma.chatMessage.count({
        where: { conversation: { userId: user.id } },
      }),
      this.prisma.document.count({
        where: { ...ownerFilter, status: DocumentStatus.PROCESSING },
      }),
      this.prisma.document.count({
        where: { ...ownerFilter, status: DocumentStatus.FAILED },
      }),
      this.prisma.document.count({
        where: { ...ownerFilter, status: DocumentStatus.COMPLETED },
      }),
    ]);

    return {
      knowledgeBases,
      documents,
      chunks,
      conversations,
      messages,
      processing,
      failed,
      completed,
    };
  }
}
