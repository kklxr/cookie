/**
 * 认证控制器
 * 处理微信登录
 */
import { Context } from 'koa';
import db from '../models';
import { code2Session } from '../services/wechatService';
import { generateToken } from '../utils/token';
import { success, error, Code } from '../utils/response';

/** 生成 6 位随机字母数字邀请码 */
function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * 微信登录
 * POST /api/auth/login
 * 参数: { code } - 微信 code 或开发阶段的 mock openid
 */
export async function login(ctx: Context) {
  const { code } = ctx.request.body as { code?: string };
  if (!code) {
    return error(ctx, Code.PARAM_ERROR, '缺少 code 参数');
  }

  const result = await code2Session(code);
  if (!result) {
    return error(ctx, Code.OPERATION_FAILED, '微信登录失败');
  }

  const { openid } = result;

  // 查找或创建用户
  let user = db.prepare('SELECT * FROM users WHERE openid = ?').get(openid) as any;
  if (!user) {
    let inviteCode = generateInviteCode();
    while (db.prepare('SELECT id FROM users WHERE invite_code = ?').get(inviteCode)) {
      inviteCode = generateInviteCode();
    }
    const stmt = db.prepare(
      'INSERT INTO users (openid, invite_code) VALUES (?, ?)'
    );
    const result = stmt.run(openid, inviteCode);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid) as any;
  }

  const token = generateToken({ userId: user.id, openid: user.openid });
  const userInfo = {
    id: user.id,
    openid: user.openid,
    nickname: user.nickname,
    avatarUrl: user.avatar_url,
    inviteCode: user.invite_code
  };

  success(ctx, { token, userInfo });
}
