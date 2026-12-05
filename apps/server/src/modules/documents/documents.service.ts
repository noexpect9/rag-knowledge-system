import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  Document as DocumentModel,
  DocumentTask as DocumentTaskModel,
  KnowledgeBase as KnowledgeBaseModel,
  Prisma,
} from '@prisma/client';
import type {
  AuthUser,
  Document,
  DocumentTask,
  PaginatedResult,
} from '@rag/shared';
import { DocumentUploadLimits, UserRole } from '@rag/shared';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rename, unlink } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import {
  resolvePagination,
  toPaginatedResult,
} from '../../common/utils/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { normalizeOriginalName } from '../../common/utils/filename';
import { DocumentProcessingService } from '../processing/document-processing.service';
import type { DocumentListQueryDto } from './dto/document-list-query.dto';

function toTask(model: DocumentTaskModel): DocumentTask {
  return {
    id: model.id,
    documentId: model.documentId,
    status: model.status,
    progress: model.progress,
    errorMessage: model.errorMessage,
    attempts: model.attempts,
    createdAt: model.createdAt.toISOString(),
    updatedAt: model.updatedAt.toISOString(),
  };
}

type DocumentWithMeta = DocumentModel & {
  _count?: { chunks: number };
  tasks?: DocumentTaskModel[];
};

function toDocument(model: DocumentWithMeta): Document {
  return {
    id: model.id,
    knowledgeBaseId: model.knowledgeBaseId,
    originalName: model.originalName,
    mimeType: model.mimeType,
    extension: model.extension,
    size: model.size.toString(),
    checksum: model.checksum,
    status: model.status,
    errorMessage: model.errorMessage,
    createdAt: model.createdAt.toISOString(),
    updatedAt: model.updatedAt.toISOString(),
    chunkCount: model._count?.chunks ?? 0,
    task: model.tasks?.[0] ? toTask(model.tasks[0]) : null,
  };
}

async function checksumFile(path: string): Promise<string> {
  const hash = createHash('sha256');
  await pipeline(createReadStream(path), hash);
  return hash.digest('hex');
}

@Injectable()
export class DocumentsService {
  private readonly uploadDir: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly processing: DocumentProcessingService,
    config: ConfigService,
  ) {
    this.uploadDir = config.getOrThrow<string>('app.upload.dir');
  }

  async upload(
    user: AuthUser,
    knowledgeBaseId: string,
    file: Express.Multer.File,
  ): Promise<Document> {
    const originalName = normalizeOriginalName(file.originalname);

    try {
      if (!originalName) {
        throw new BadRequestException('文件名不能为空');
      }
      if (originalName.length > DocumentUploadLimits.ORIGINAL_NAME_MAX) {
        throw new BadRequestException(
          `文件名不能超过 ${DocumentUploadLimits.ORIGINAL_NAME_MAX} 个字符`,
        );
      }

      await this.getAccessibleKnowledgeBase(user, knowledgeBaseId);

      const storagePath = join(knowledgeBaseId, file.filename);
      const targetPath = this.resolveStoragePath(storagePath);
      await mkdir(dirname(targetPath), { recursive: true });
      await rename(file.path, targetPath);

      try {
        const checksum = await checksumFile(targetPath);
        const created = await this.prisma.document.create({
          data: {
            knowledgeBaseId,
            originalName,
            storedName: file.filename,
            storagePath,
            mimeType: file.mimetype,
            extension: extname(originalName).toLowerCase(),
            size: BigInt(file.size),
            checksum,
          },
        });
        await this.processing.enqueue(created.id);
        return toDocument(created);
      } catch (error) {
        await unlink(targetPath).catch(() => undefined);
        throw error;
      }
    } catch (error) {
      await unlink(file.path).catch(() => undefined);
      throw error;
    }
  }

  async findAll(
    user: AuthUser,
    knowledgeBaseId: string,
    query: DocumentListQueryDto,
  ): Promise<PaginatedResult<Document>> {
    await this.getAccessibleKnowledgeBase(user, knowledgeBaseId);
    const { page, pageSize, skip, take } = resolvePagination(query);
    const keyword = query.keyword?.trim();
    const where: Prisma.DocumentWhereInput = {
      knowledgeBaseId,
      ...(query.status ? { status: query.status } : {}),
      ...(keyword
        ? {
            originalName: {
              contains: keyword,
              mode: 'insensitive' as const,
            },
          }
        : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.document.count({ where }),
      this.prisma.document.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: {
          _count: { select: { chunks: true } },
          tasks: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
      }),
    ]);

    return toPaginatedResult(rows.map(toDocument), total, page, pageSize);
  }

  async findOne(user: AuthUser, id: string): Promise<Document> {
    const document = await this.getAccessibleDocument(user, id);
    const [withMeta, task] = await Promise.all([
      this.prisma.document.findUniqueOrThrow({
        where: { id: document.id },
        include: { _count: { select: { chunks: true } } },
      }),
      this.processing.latestTask(document.id),
    ]);
    return toDocument({ ...withMeta, tasks: task ? [task] : [] });
  }

  /** 重新处理：允许失败/已完成文档重新解析，处理中拒绝重复提交 */
  async reprocess(user: AuthUser, id: string): Promise<{ success: boolean }> {
    const document = await this.getAccessibleDocument(user, id);
    if (document.status === 'PROCESSING') {
      throw new BadRequestException('文档正在处理中，请稍后再试');
    }
    await this.prisma.document.update({
      where: { id: document.id },
      data: { status: 'UPLOADED', errorMessage: null },
    });
    await this.processing.enqueue(document.id);
    return { success: true };
  }

  async findTask(user: AuthUser, id: string): Promise<DocumentTask | null> {
    const document = await this.getAccessibleDocument(user, id);
    const task = await this.processing.latestTask(document.id);
    return task ? toTask(task) : null;
  }

  async remove(user: AuthUser, id: string): Promise<{ success: boolean }> {
    const document = await this.getAccessibleDocument(user, id);
    const path = this.resolveStoragePath(document.storagePath);
    await unlink(path).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await this.prisma.document.delete({ where: { id } });
    return { success: true };
  }

  private resolveStoragePath(storagePath: string): string {
    const resolved = resolve(this.uploadDir, storagePath);
    const relativePath = relative(this.uploadDir, resolved);
    if (relativePath.startsWith(`..${sep}`) || relativePath === '..') {
      throw new BadRequestException('文档存储路径不合法');
    }
    return resolved;
  }

  private async getAccessibleKnowledgeBase(
    user: AuthUser,
    id: string,
  ): Promise<KnowledgeBaseModel> {
    const knowledgeBase = await this.prisma.knowledgeBase.findUnique({
      where: { id },
    });
    if (!knowledgeBase) {
      throw new NotFoundException('知识库不存在');
    }
    if (knowledgeBase.ownerId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('无权访问该知识库');
    }
    return knowledgeBase;
  }

  private async getAccessibleDocument(
    user: AuthUser,
    id: string,
  ): Promise<DocumentModel> {
    const document = await this.prisma.document.findUnique({
      where: { id },
      include: { knowledgeBase: { select: { ownerId: true } } },
    });
    if (!document) {
      throw new NotFoundException('文档不存在');
    }
    if (
      document.knowledgeBase.ownerId !== user.id &&
      user.role !== UserRole.ADMIN
    ) {
      throw new ForbiddenException('无权访问该文档');
    }
    return document;
  }
}
