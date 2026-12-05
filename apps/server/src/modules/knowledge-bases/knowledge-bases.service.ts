import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  KnowledgeBase as KnowledgeBaseModel,
  Prisma,
} from '@prisma/client';
import type { AuthUser, KnowledgeBase, PaginatedResult } from '@rag/shared';
import { UserRole } from '@rag/shared';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import {
  resolvePagination,
  toPaginatedResult,
} from '../../common/utils/pagination';
import {
  isRecordNotFoundError,
  isUniqueConstraintError,
} from '../../common/utils/prisma-error';
import { PrismaService } from '../../prisma/prisma.service';
import type { CreateKnowledgeBaseDto } from './dto/create-knowledge-base.dto';
import type { KnowledgeBaseListQueryDto } from './dto/knowledge-base-list-query.dto';
import type { UpdateKnowledgeBaseDto } from './dto/update-knowledge-base.dto';

function toKnowledgeBase(model: KnowledgeBaseModel): KnowledgeBase {
  return {
    id: model.id,
    name: model.name,
    description: model.description,
    ownerId: model.ownerId,
    createdAt: model.createdAt.toISOString(),
    updatedAt: model.updatedAt.toISOString(),
  };
}

@Injectable()
export class KnowledgeBasesService {
  private readonly uploadDir: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.uploadDir = config.getOrThrow<string>('app.upload.dir');
  }

  async create(
    ownerId: string,
    dto: CreateKnowledgeBaseDto,
  ): Promise<KnowledgeBase> {
    try {
      const created = await this.prisma.knowledgeBase.create({
        data: {
          name: dto.name,
          description: dto.description?.trim() || null,
          ownerId,
        },
      });
      return toKnowledgeBase(created);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException('已存在同名知识库');
      }
      throw error;
    }
  }

  /**
   * 列表只返回当前用户自己的知识库。
   * 管理员对单个知识库有查看/维护权限（见 assertCanAccess），但不在此处越权浏览。
   */
  async findAll(
    ownerId: string,
    query: KnowledgeBaseListQueryDto,
  ): Promise<PaginatedResult<KnowledgeBase>> {
    const { page, pageSize, skip, take } = resolvePagination(query);
    const keyword = query.keyword?.trim();

    const where: Prisma.KnowledgeBaseWhereInput = {
      ownerId,
      ...(keyword
        ? {
            OR: [
              { name: { contains: keyword, mode: 'insensitive' as const } },
              {
                description: {
                  contains: keyword,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.knowledgeBase.count({ where }),
      this.prisma.knowledgeBase.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take,
      }),
    ]);

    return toPaginatedResult(rows.map(toKnowledgeBase), total, page, pageSize);
  }

  async findOne(user: AuthUser, id: string): Promise<KnowledgeBase> {
    const model = await this.getAccessible(user, id);
    return toKnowledgeBase(model);
  }

  async update(
    user: AuthUser,
    id: string,
    dto: UpdateKnowledgeBaseDto,
  ): Promise<KnowledgeBase> {
    if (dto.name === undefined && dto.description === undefined) {
      throw new BadRequestException('至少需要提交一个可修改字段');
    }

    await this.getAccessible(user, id);

    const data: Prisma.KnowledgeBaseUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) {
      data.description = dto.description.trim() || null;
    }

    try {
      const updated = await this.prisma.knowledgeBase.update({
        where: { id },
        data,
      });
      return toKnowledgeBase(updated);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException('已存在同名知识库');
      }
      if (isRecordNotFoundError(error)) {
        throw new NotFoundException('知识库不存在');
      }
      throw error;
    }
  }

  async remove(user: AuthUser, id: string): Promise<{ success: boolean }> {
    await this.getAccessible(user, id);

    try {
      await this.prisma.knowledgeBase.delete({ where: { id } });
    } catch (error) {
      if (isRecordNotFoundError(error)) {
        throw new NotFoundException('知识库不存在');
      }
      throw error;
    }

    await rm(join(this.uploadDir, id), { recursive: true, force: true });
    return { success: true };
  }

  /**
   * 统一权限校验：只有知识库归属者本人或管理员可访问。
   * 资源不存在返回 404，存在但无权限返回 403。
   */
  private async getAccessible(
    user: AuthUser,
    id: string,
  ): Promise<KnowledgeBaseModel> {
    const model = await this.prisma.knowledgeBase.findUnique({
      where: { id },
    });
    if (!model) {
      throw new NotFoundException('知识库不存在');
    }
    if (model.ownerId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('无权访问该知识库');
    }
    return model;
  }
}
