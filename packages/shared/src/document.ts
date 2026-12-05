import type { PaginationQuery } from './api';

export const DocumentStatus = {
  UPLOADED: 'UPLOADED',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type DocumentStatus =
  (typeof DocumentStatus)[keyof typeof DocumentStatus];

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
