import { Module, UnsupportedMediaTypeException } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { DocumentUploadLimits } from '@rag/shared';
import { mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { diskStorage } from 'multer';
import { DocumentsController } from './documents.controller';
import { ProcessingModule } from '../processing/processing.module';
import { DocumentsService } from './documents.service';

const ALLOWED_MIME_TYPES: Record<string, readonly string[]> = {
  '.pdf': ['application/pdf'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  '.txt': ['text/plain'],
  '.md': ['text/markdown', 'text/plain'],
};

@Module({
  imports: [
    ConfigModule,
    ProcessingModule,
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const uploadDir = config.getOrThrow<string>('app.upload.dir');
        const tempDir = join(uploadDir, '.tmp');
        mkdirSync(tempDir, { recursive: true });

        return {
          storage: diskStorage({
            destination: tempDir,
            filename: (_request, file, callback) => {
              callback(
                null,
                `${randomUUID()}${extname(file.originalname).toLowerCase()}`,
              );
            },
          }),
          limits: {
            fileSize:
              config.get<number>('app.upload.maxFileSizeMb', 50) * 1024 * 1024,
            files: 1,
          },
          fileFilter: (_request, file, callback) => {
            const extension = extname(file.originalname).toLowerCase();
            const allowedMimeTypes = ALLOWED_MIME_TYPES[extension];
            const valid =
              DocumentUploadLimits.ALLOWED_EXTENSIONS.includes(
                extension as (typeof DocumentUploadLimits.ALLOWED_EXTENSIONS)[number],
              ) && allowedMimeTypes?.includes(file.mimetype);

            if (!valid) {
              callback(
                new UnsupportedMediaTypeException(
                  '仅支持 PDF、DOCX、TXT、MD 文件，且文件类型必须与扩展名一致',
                ),
                false,
              );
              return;
            }
            callback(null, true);
          },
        };
      },
    }),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
})
export class DocumentsModule {}
