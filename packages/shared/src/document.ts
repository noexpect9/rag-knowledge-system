import type { PaginationQuery } from './api';

export const DocumentStatus = {
  UPLOADED: 'UPLOADED',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type DocumentStatus =
  (typeof DocumentStatus)[keyof typeof DocumentStatus];

export const TaskStatus = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export interface DocumentTask {
  id: string;
  documentId: string;
  status: TaskStatus;
  progress: number;
  errorMessage: string | null;
  attempts: number;
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  id: string;
  knowledgeBaseId: string;
  originalName: string;
  mimeType: string;
  extension: string;
  size: string;
  checksum: string;
  status: DocumentStatus;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  /** 已写入的分块数量（列表接口聚合返回） */
  chunkCount?: number;
  /** 最近一次处理任务，用于展示进度和失败原因 */
  task?: DocumentTask | null;
}

export interface DocumentListQuery extends PaginationQuery {
  keyword?: string;
  status?: DocumentStatus;
}

export const DocumentUploadLimits = {
  DEFAULT_MAX_FILE_SIZE_MB: 50,
  ORIGINAL_NAME_MAX: 255,
  ALLOWED_EXTENSIONS: ['.pdf', '.docx', '.txt', '.md'],
} as const;
