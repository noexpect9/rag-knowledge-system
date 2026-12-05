import type { PaginationQuery } from './api';

export type MessageRole = 'USER' | 'ASSISTANT';

export interface Citation {
  id?: string;
  chunkId: string;
  documentId: string;
  documentName: string;
  page: number | null;
  quote: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  citations: Citation[];
  feedback?: { rating: number; reason: string | null } | null;
}

export interface ConversationSummary {
  id: string;
  /** null 表示会话范围为当前用户的全部知识库 */
  knowledgeBaseId: string | null;
  knowledgeBaseName?: string;
  title: string;
  messageCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ChatMessage[];
}

export interface ConversationListQuery extends PaginationQuery {}

export interface CreateConversationRequest {
  knowledgeBaseId?: string;
  title?: string;
}

export interface ChatRequest {
  conversationId?: string;
  /** 不传表示在当前用户的全部知识库中检索 */
  knowledgeBaseId?: string;
  question: string;
  topK?: number;
}

export type ChatStreamEvent =
  | {
      type: 'meta';
      conversationId: string;
      userMessageId: string;
      assistantMessageId: string;
    }
  | { type: 'sources'; citations: Citation[] }
  | { type: 'token'; content: string }
  | { type: 'done'; conversationId: string }
  | { type: 'error'; message: string };

export interface FeedbackRequest {
  messageId: string;
  rating: 1 | -1;
  reason?: string;
}

export interface StatisticsOverview {
  knowledgeBases: number;
  documents: number;
  chunks: number;
  conversations: number;
  messages: number;
  processing: number;
  failed: number;
  completed: number;
}
