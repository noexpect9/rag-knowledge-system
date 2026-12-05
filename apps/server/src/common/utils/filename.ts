import { basename } from 'node:path';

/**
 * 修正 multipart 文件名编码。
 * busboy 默认按 latin1 解析 Content-Disposition 的 filename，UTF-8 中文会被解码成乱码；
 * 这里检测 latin1 范围内的字符并尝试还原为 UTF-8，ASCII 文件名保持不变。
 */
export function normalizeOriginalName(raw: string): string {
  const name = basename(raw.replaceAll('\\', '/')).replaceAll('\0', '');
  if (!/[\u0080-\u00ff]/.test(name)) return name;

  const decoded = Buffer.from(name, 'latin1').toString('utf8');
  return decoded.includes('\ufffd') ? name : decoded;
}
