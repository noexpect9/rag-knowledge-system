import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { DocumentProcessingService } from './document-processing.service';

@Module({
  imports: [AiModule],
  providers: [DocumentProcessingService],
  exports: [DocumentProcessingService],
})
export class ProcessingModule {}
