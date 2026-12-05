import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { PaginatedResult, UserSummary } from '@rag/shared';
import { UserRole } from '@rag/shared';
import { toUserSummary } from '../../common/mappers/user.mapper';
import {
  resolvePagination,
  toPaginatedResult,
} from '../../common/utils/pagination';
import { hashPassword } from '../../common/utils/password';
import { isUniqueConstraintError } from '../../common/utils/prisma-error';
import { PrismaService } from '../../prisma/prisma.service';
import type { CreateUserDto } from './dto/create-user.dto';
import type { UpdateUserDto } from './dto/update-user.dto';
import type { UserListQueryDto } from './dto/user-list-query.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    query: UserListQueryDto,
  ): Promise<PaginatedResult<UserSummary>> {
    const { page, pageSize, skip, take } = resolvePagination(query);
    const keyword = query.keyword?.trim();

    const where: Prisma.UserWhereInput = keyword
      ? {
          OR: [
            { email: { contains: keyword, mode: 'insensitive' } },
            { name: { contains: keyword, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, users] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
    ]);

    return toPaginatedResult(users.map(toUserSummary), total, page, pageSize);
  }

  async create(dto: CreateUserDto): Promise<UserSummary> {
    const passwordHash = await hashPassword(dto.password);

    try {
      const user = await this.prisma.user.create({
        data: {
          email: dto.email,
          name: dto.name,
          passwordHash,
          role: dto.role ?? UserRole.USER,
        },
      });
      return toUserSummary(user);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException('该邮箱已被注册');
      }
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateUserDto,
    currentUserId: string,
  ): Promise<UserSummary> {
    if (
      dto.name === undefined &&
      dto.password === undefined &&
      dto.role === undefined
    ) {
      throw new BadRequestException('至少需要提交一个可修改字段');
    }

    // 密码哈希比较耗时，放在事务外计算，缩短数据库事务持有时间
    const passwordHash = dto.password
      ? await hashPassword(dto.password)
      : undefined;

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException('用户不存在');
      }

      if (
        existing.id === currentUserId &&
        dto.role !== undefined &&
        dto.role !== existing.role
      ) {
        throw new BadRequestException('不能修改自己的角色');
      }

      if (existing.role === UserRole.ADMIN && dto.role === UserRole.USER) {
        const adminCount = await tx.user.count({
          where: { role: UserRole.ADMIN },
        });
        if (adminCount <= 1) {
          throw new BadRequestException('系统至少需要保留一名管理员');
        }
      }

      const data: Prisma.UserUpdateInput = {};
      if (dto.name !== undefined) data.name = dto.name;
      if (dto.role !== undefined) data.role = dto.role;
      if (passwordHash) data.passwordHash = passwordHash;

      const updated = await tx.user.update({ where: { id }, data });
      return toUserSummary(updated);
    });
  }
}
