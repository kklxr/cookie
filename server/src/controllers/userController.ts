/**
 * 用户控制器
 * 获取/更新用户信息
 */
import { Context } from 'koa';
import db from '../models';
import { success, error, Code } from '../utils/response';

/**
 * 获取当前用户信息
 * GET /api/user/info
 */
export async function getInfo(ctx: Context) {
  const { userId } = ctx.state.user;
  const user = db.prepare('SELECT id, openid, nickname, avatar_url, invite_code, created_at FROM users WHERE id = ?').get(userId) as any;
  if (!user) {
    return error(ctx, Code.NOT_FOUND, '用户不存在');
  }
  success(ctx, {
    id: user.id,
    nickname: user.nickname,
    avatarUrl: user.avatar_url,
    inviteCode: user.invite_code,
    createdAt: user.created_at
  });
}

/**
 * 更新用户昵称和头像
 * PUT /api/user/update
 * 参数: { nickname?, avatarUrl? }
 */
export async function update(ctx: Context) {
  const { userId } = ctx.state.user;
  const { nickname, avatarUrl } = ctx.request.body as { nickname?: string; avatarUrl?: string };

  const updates: string[] = [];
  const values: any[] = [];
  if (nickname !== undefined) {
    updates.push('nickname = ?');
    values.push(nickname);
  }
  if (avatarUrl !== undefined) {
    updates.push('avatar_url = ?');
    values.push(avatarUrl);
  }
  if (updates.length === 0) {
    return error(ctx, Code.PARAM_ERROR, '请提供 nickname 或 avatarUrl');
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  values.push(userId);

  db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  const user = db.prepare('SELECT id, nickname, avatar_url, invite_code FROM users WHERE id = ?').get(userId) as any;
  success(ctx, {
    id: user.id,
    nickname: user.nickname,
    avatarUrl: user.avatar_url,
    inviteCode: user.invite_code
  });
}
