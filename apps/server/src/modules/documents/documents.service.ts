import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  Document as DocumentModel,
  KnowledgeBase as KnowledgeBaseModel,
  Prisma,
} from '@prisma/client';
import type { AuthUser, Document, PaginatedResult } from '@rag/shared';
import { DocumentUploadLimits, UserRole } from '@rag/shared';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rename, unlink } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import {
  basename,
  dirname,
  extname,
  join,
  relative,
  resolve,
  sep,
} from 'node:path';
import {
  resolvePagination,
  toPaginatedResult,
} from '../../common/utils/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import type { DocumentListQueryDto } from './dto/document-list-query.dto';

function toDocument(model: DocumentModel): Document {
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
    config: ConfigService,
  ) {
    this.uploadDir = config.getOrThrow<string>('app.upload.dir');
  }

  async upload(
    user: AuthUser,
    knowledgeBaseId: string,
    file: Express.Multer.File,
  ): Promise<Document> {
    const originalName = basename(
      file.originalname.replaceAll('\\', '/'),
    ).replaceAll('\0', '');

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
      }),
    ]);

    return toPaginatedResult(rows.map(toDocument), total, page, pageSize);
  }

  async findOne(user: AuthUser, id: string): Promise<Document> {
    return toDocument(await this.getAccessibleDocument(user, id));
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
