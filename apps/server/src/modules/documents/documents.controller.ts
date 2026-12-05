import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type {
  AuthUser,
  Document,
  DocumentTask,
  PaginatedResult,
} from '@rag/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DocumentListQueryDto } from './dto/document-list-query.dto';
import { DocumentsService } from './documents.service';

const KNOWLEDGE_BASE_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () => new BadRequestException('知识库 ID 格式不正确'),
});
const DOCUMENT_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () => new BadRequestException('文档 ID 格式不正确'),
});

@Controller()
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get('knowledge-bases/:knowledgeBaseId/documents')
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('knowledgeBaseId', KNOWLEDGE_BASE_ID_PIPE) knowledgeBaseId: string,
    @Query() query: DocumentListQueryDto,
  ): Promise<PaginatedResult<Document>> {
    return this.documentsService.findAll(user, knowledgeBaseId, query);
  }

  @Post('knowledge-bases/:knowledgeBaseId/documents')
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @CurrentUser() user: AuthUser,
    @Param('knowledgeBaseId', KNOWLEDGE_BASE_ID_PIPE) knowledgeBaseId: string,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<Document> {
    if (!file) {
      throw new BadRequestException('请选择要上传的文件');
    }
    return this.documentsService.upload(user, knowledgeBaseId, file);
  }

  @Get('documents/:id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', DOCUMENT_ID_PIPE) id: string,
  ): Promise<Document> {
    return this.documentsService.findOne(user, id);
  }

  @Post('documents/:id/reprocess')
  reprocess(
    @CurrentUser() user: AuthUser,
    @Param('id', DOCUMENT_ID_PIPE) id: string,
  ): Promise<{ success: boolean }> {
    return this.documentsService.reprocess(user, id);
  }

  @Get('documents/:id/task')
  findTask(
    @CurrentUser() user: AuthUser,
    @Param('id', DOCUMENT_ID_PIPE) id: string,
  ): Promise<DocumentTask | null> {
    return this.documentsService.findTask(user, id);
  }

  @Delete('documents/:id')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', DOCUMENT_ID_PIPE) id: string,
  ): Promise<{ success: boolean }> {
    return this.documentsService.remove(user, id);
  }
}
