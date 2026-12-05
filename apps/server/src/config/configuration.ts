import { registerAs } from '@nestjs/config';
import { basename, dirname, isAbsolute, resolve } from 'node:path';

/** 读取必填环境变量，缺失时直接抛出，避免服务带着空配置启动 */
function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === '') {
    throw new Error(`缺少必需的环境变量 ${key}，请检查仓库根目录的 .env 文件`);
  }
  return value;
}

function toInt(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function resolveUploadDir(raw: string): string {
  if (isAbsolute(raw)) return raw;

  const cwd = process.cwd();
  const isServerPackage =
    basename(cwd) === 'server' && basename(dirname(cwd)) === 'apps';
  const workspaceRoot = isServerPackage ? resolve(cwd, '../..') : cwd;
  return resolve(workspaceRoot, raw);
}

/**
 * 把 JWT_EXPIRES_IN 这类时长字符串（7d / 12h / 30m / 3600s）
 * 统一换算成秒，供 jsonwebtoken 与 Cookie maxAge 共用。
 */
function toSeconds(raw: string | undefined, fallbackSeconds: number): number {
  if (!raw) return fallbackSeconds;
  const matched = /^(\d+)\s*([smhdw])?$/i.exec(raw.trim());
  if (!matched) return fallbackSeconds;
  const amount = Number.parseInt(matched[1], 10);
  const unit = (matched[2] ?? 's').toLowerCase();
  const multiplier: Record<string, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
    w: 7 * 24 * 60 * 60,
  };
  return amount * (multiplier[unit] ?? 1);
}

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: toInt('SERVER_PORT', 3001),
  /** 全局 API 前缀，例如 api/v1 */
  apiPrefix: (process.env.API_PREFIX ?? '/api/v1').replace(/^\/+|\/+$/g, ''),
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  databaseUrl: requireEnv('DATABASE_URL'),

  jwt: {
    secret: requireEnv('JWT_SECRET'),
    /** Token 有效期（秒），默认 7 天 */
    expiresInSeconds: toSeconds(process.env.JWT_EXPIRES_IN, 7 * 24 * 60 * 60),
  },

  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: toInt('REDIS_PORT', 6379),
    password: process.env.REDIS_PASSWORD || undefined,
  },

  upload: {
    dir: resolveUploadDir(process.env.UPLOAD_DIR ?? 'storage/uploads'),
    maxFileSizeMb: toInt('MAX_FILE_SIZE_MB', 50),
  },

  embedding: {
    baseUrl: process.env.EMBEDDING_BASE_URL ?? '',
    apiKey: process.env.EMBEDDING_API_KEY ?? '',
    model: process.env.EMBEDDING_MODEL ?? 'text-embedding-v3',
    /** 必须与 pgvector 列定义一致，变更需迁移并重新向量化 */
    dimension: toInt('EMBEDDING_DIMENSION', 1024),
  },

  llm: {
    provider: process.env.LLM_PROVIDER ?? 'deepseek',
    baseUrl: process.env.LLM_BASE_URL ?? '',
    apiKey: process.env.LLM_API_KEY ?? '',
    model: process.env.LLM_MODEL ?? 'deepseek-chat',
  },

  rag: {
    chunkSize: toInt('CHUNK_SIZE', 800),
    chunkOverlap: toInt('CHUNK_OVERLAP', 120),
    topK: toInt('RETRIEVAL_TOP_K', 3),
    /** 余弦相似度阈值，低于该值的片段不进入上下文 */
    scoreThreshold: Number.parseFloat(
      process.env.RETRIEVAL_SCORE_THRESHOLD ?? '0.25',
    ),
  },
}));
