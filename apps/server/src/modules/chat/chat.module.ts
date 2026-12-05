import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import {
  ChatController,
  ConversationsController,
  FeedbackController,
  StatisticsController,
} from './chat.controller';
import { ConversationsService } from './conversations.service';
import { FeedbackService } from './feedback.service';
import { RagChatService } from './rag-chat.service';
import { StatisticsService } from './statistics.service';

@Module({
  imports: [AiModule],
  controllers: [
    ConversationsController,
    ChatController,
    FeedbackController,
    StatisticsController,
  ],
  providers: [
    ConversationsService,
    RagChatService,
    FeedbackService,
    StatisticsService,
  ],
})
export class ChatModule {}
