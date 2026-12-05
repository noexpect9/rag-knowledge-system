import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { AuthUser, KnowledgeBase, PaginatedResult } from '@rag/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateKnowledgeBaseDto } from './dto/create-knowledge-base.dto';
import { KnowledgeBaseListQueryDto } from './dto/knowledge-base-list-query.dto';
import { UpdateKnowledgeBaseDto } from './dto/update-knowledge-base.dto';
import { KnowledgeBasesService } from './knowledge-bases.service';

const UUID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () => new BadRequestException('知识库 ID 格式不正确'),
});

@Controller('knowledge-bases')
export class KnowledgeBasesController {
  constructor(private readonly knowledgeBasesService: KnowledgeBasesService) {}

  /** GET /api/v1/knowledge-bases */
  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Query() query: KnowledgeBaseListQueryDto,
  ): Promise<PaginatedResult<KnowledgeBase>> {
    return this.knowledgeBasesService.findAll(user.id, query);
  }

  /** POST /api/v1/knowledge-bases */
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateKnowledgeBaseDto,
  ): Promise<KnowledgeBase> {
    return this.knowledgeBasesService.create(user.id, dto);
  }

  /** GET /api/v1/knowledge-bases/:id */
  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', UUID_PIPE) id: string,
  ): Promise<KnowledgeBase> {
    return this.knowledgeBasesService.findOne(user, id);
  }

  /** PATCH /api/v1/knowledge-bases/:id */
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', UUID_PIPE) id: string,
    @Body() dto: UpdateKnowledgeBaseDto,
  ): Promise<KnowledgeBase> {
    return this.knowledgeBasesService.update(user, id, dto);
  }

  /** DELETE /api/v1/knowledge-bases/:id */
  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', UUID_PIPE) id: string,
  ): Promise<{ success: boolean }> {
    return this.knowledgeBasesService.remove(user, id);
  }
}
