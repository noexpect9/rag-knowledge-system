import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser, FeedbackRequest } from '@rag/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async save(
    user: AuthUser,
    dto: FeedbackRequest,
  ): Promise<{ success: boolean }> {
    const message = await this.prisma.chatMessage.findUnique({
      where: { id: dto.messageId },
      select: { conversation: { select: { userId: true } } },
    });
    if (!message) {
      throw new NotFoundException('消息不存在');
    }
    if (message.conversation.userId !== user.id) {
      throw new NotFoundException('消息不存在');
    }

    await this.prisma.feedback.upsert({
      where: { messageId: dto.messageId },
      update: {
        rating: dto.rating,
        reason: dto.reason?.trim() || null,
      },
      create: {
        messageId: dto.messageId,
        userId: user.id,
        rating: dto.rating,
        reason: dto.reason?.trim() || null,
      },
    });
    return { success: true };
  }
}
