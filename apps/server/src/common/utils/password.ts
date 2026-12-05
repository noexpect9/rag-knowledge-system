import { compare, hash } from 'bcryptjs';

/**
 * bcrypt 成本因子。10 在普通云服务器上单次约几十毫秒，
 * 兼顾登录响应速度与离线暴力破解成本。
 */
const BCRYPT_ROUNDS = 10;

export function hashPassword(plainPassword: string): Promise<string> {
  return hash(plainPassword, BCRYPT_ROUNDS);
}

/** 使用 bcrypt 内建的常数时间比较，避免明文与哈希比较的时序泄漏 */
export function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return compare(plainPassword, passwordHash);
}
