import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';

export interface ParsedSection {
  page: number | null;
  text: string;
}

interface PdfTextItem {
  str?: string;
  transform?: number[];
}

interface PdfPageData {
  getTextContent(options: {
    normalizeWhitespace: boolean;
    disableCombineTextItems: boolean;
  }): Promise<{ items: PdfTextItem[] }>;
}

export function cleanText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replaceAll('\u0000', '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * 解析 PDF/DOCX/TXT/MD。
 * PDF 通过自定义 pagerender 保留页码；其余格式无法可靠还原页码，page 为 null。
 */
export async function parseDocument(
  filePath: string,
  extension: string,
): Promise<ParsedSection[]> {
  const ext = extension.toLowerCase();

  if (ext === '.txt' || ext === '.md') {
    const text = await readFile(filePath, 'utf8');
    return [{ page: null, text }];
  }

  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ path: filePath });
    return [{ page: null, text: result.value }];
  }

  if (ext === '.pdf') {
    const buffer = await readFile(filePath);
    const pages: string[] = [];

    const result = await pdfParse(buffer, {
      pagerender: async (pageData: PdfPageData) => {
        const content = await pageData.getTextContent({
          normalizeWhitespace: true,
          disableCombineTextItems: false,
        });
        let text = '';
        let lastY: number | undefined;
        for (const item of content.items) {
          const y = item.transform?.[5];
          if (
            lastY !== undefined &&
            y !== undefined &&
            Math.abs(y - lastY) > 2
          ) {
            text += '\n';
          }
          text += item.str ?? '';
          lastY = y;
        }
        pages.push(text);
        return text;
      },
    });

    if (pages.length > 0) {
      return pages.map((text, index) => ({
        page: index + 1,
        text: cleanText(text),
      }));
    }
    return [{ page: null, text: result.text }];
  }

  throw new Error(`不支持的文件类型：${extname(filePath) || ext}`);
}
