import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { AuthUser, PaginatedResult, UserSummary } from '@rag/shared';
import { UserRole } from '@rag/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserListQueryDto } from './dto/user-list-query.dto';
import { UsersService } from './users.service';

/** 用户管理仅管理员可访问，普通用户只能查看 /auth/me */
@Controller('users')
@Roles(UserRole.ADMIN)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** GET /api/v1/users?page=1&pageSize=10&keyword= */
  @Get()
  findAll(
    @Query() query: UserListQueryDto,
  ): Promise<PaginatedResult<UserSummary>> {
    return this.usersService.findAll(query);
  }

  /** POST /api/v1/users */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateUserDto): Promise<UserSummary> {
    return this.usersService.create(dto);
  }

  /** PATCH /api/v1/users/:id */
  @Patch(':id')
  update(
    @Param(
      'id',
      new ParseUUIDPipe({
        exceptionFactory: () => new BadRequestException('用户 ID 格式不正确'),
      }),
    )
    id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() currentUser: AuthUser,
  ): Promise<UserSummary> {
    return this.usersService.update(id, dto, currentUser.id);
  }
}
