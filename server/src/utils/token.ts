/**
 * JWT Token 工具
 * 用于生成和验证用户登录 token
 */
import jwt from 'jsonwebtoken';
import config from '../config';

export interface TokenPayload {
  userId: number;
  openid: string;
}

/**
 * 生成 JWT token
 */
export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwt.secret, { expiresIn: 30 * 24 * 60 * 60 }); // 30 天
}

/**
 * 验证并解析 JWT token
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as TokenPayload;
    return decoded;
  } catch {
    return null;
  }
}
