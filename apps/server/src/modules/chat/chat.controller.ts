import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type {
  AuthUser,
  ConversationDetail,
  ConversationSummary,
  PaginatedResult,
  StatisticsOverview,
} from '@rag/shared';
import type { Request, Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ConversationsService } from './conversations.service';
import { ChatRequestDto } from './dto/chat-request.dto';
import { ConversationListQueryDto } from './dto/conversation-list-query.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { FeedbackDto } from './dto/feedback.dto';
import { FeedbackService } from './feedback.service';
import { RagChatService } from './rag-chat.service';
import { StatisticsService } from './statistics.service';

const UUID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () => new BadRequestException('ID 格式不正确'),
});

@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Query() query: ConversationListQueryDto,
  ): Promise<PaginatedResult<ConversationSummary>> {
    return this.conversations.findAll(user, query);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateConversationDto,
  ): Promise<ConversationSummary> {
    return this.conversations.create(user, dto);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', UUID_PIPE) id: string,
  ): Promise<ConversationDetail> {
    return this.conversations.findOne(user, id);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', UUID_PIPE) id: string,
  ): Promise<{ success: boolean }> {
    return this.conversations.remove(user, id);
  }
}

@Controller('chat')
export class ChatController {
  constructor(private readonly chat: RagChatService) {}

  /** POST /api/v1/chat/completions，SSE 流式返回 */
  @Post('completions')
  @HttpCode(HttpStatus.OK)
  async completions(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChatRequestDto,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    response.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('X-Accel-Buffering', 'no');
    response.flushHeaders();
    response.write(': connected\n\n');

    const closed = { value: false };
    request.on('close', () => {
      closed.value = true;
    });

    try {
      for await (const event of this.chat.stream(user, dto)) {
        if (closed.value) continue;
        response.write(`data: ${JSON.stringify(event)}\n\n`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '问答处理失败';
      if (!closed.value) {
        response.write(
          `data: ${JSON.stringify({ type: 'error', message })}\n\n`,
        );
      }
    } finally {
      if (!closed.value) response.end();
    }
  }
}

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post()
  save(
    @CurrentUser() user: AuthUser,
    @Body() dto: FeedbackDto,
  ): Promise<{ success: boolean }> {
    return this.feedback.save(user, dto);
  }
}

@Controller('statistics')
export class StatisticsController {
  constructor(private readonly statistics: StatisticsService) {}

  @Get('overview')
  overview(@CurrentUser() user: AuthUser): Promise<StatisticsOverview> {
    return this.statistics.overview(user);
  }
}
