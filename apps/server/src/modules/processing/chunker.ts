import type { ParsedSection } from './document-parser';

export interface ChunkDraft {
  index: number;
  content: string;
  page: number | null;
}

export interface ChunkOptions {
  /** 目标分块长度（字符） */
  chunkSize: number;
  /** 相邻分块重叠长度（字符） */
  overlap: number;
}

const MAX_CHUNK_SIZE = 1200;

/** 按段落累积分块，超长段落再按句子切分；保留页码并做尾部重叠 */
export function chunkSections(
  sections: ParsedSection[],
  options: ChunkOptions,
): ChunkDraft[] {
  const target = Math.max(200, options.chunkSize);
  const overlap = Math.max(0, Math.min(options.overlap, target / 2));
  const drafts: ChunkDraft[] = [];
  let index = 0;

  for (const section of sections) {
    const paragraphs = section.text
      .split(/\n{2,}/)
      .map((part) => part.trim())
      .filter(Boolean);

    let buffer = '';
    const flush = () => {
      const content = buffer.trim();
      if (content.length === 0) return;
      drafts.push({ index, content, page: section.page });
      index += 1;
      buffer = overlap > 0 ? content.slice(-overlap) : '';
    };

    for (const paragraph of paragraphs) {
      const pieces =
        paragraph.length <= MAX_CHUNK_SIZE
          ? [paragraph]
          : splitLongParagraph(paragraph, MAX_CHUNK_SIZE);

      for (const piece of pieces) {
        if (
          buffer.length > 0 &&
          buffer.length + piece.length + 2 > MAX_CHUNK_SIZE
        ) {
          flush();
        }
        buffer = buffer ? `${buffer}\n\n${piece}` : piece;
        if (buffer.length >= target) flush();
      }
    }
    flush();
  }

  return drafts.filter((draft) => draft.content.length >= 20);
}

function splitLongParagraph(paragraph: string, maxLength: number): string[] {
  const sentences = paragraph.split(/(?<=[。！？!?；;])\s*/);
  const pieces: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length > maxLength) {
      if (current) {
        pieces.push(current);
        current = '';
      }
      for (let start = 0; start < sentence.length; start += maxLength) {
        pieces.push(sentence.slice(start, start + maxLength));
      }
      continue;
    }
    if (current.length + sentence.length > maxLength) {
      pieces.push(current);
      current = '';
    }
    current += sentence;
  }
  if (current) pieces.push(current);
  return pieces.filter(Boolean);
}
