/**
 * 关系控制器
 * 绑定/解除情侣关系，获取关系信息
 */
import { Context } from 'koa';
import db from '../models';
import { success, error, Code } from '../utils/response';

/** 默认分类（绑定关系时自动创建） */
const DEFAULT_CATEGORIES = [
  { name: '荤菜', icon: '', sort: 0 },
  { name: '素菜', icon: '', sort: 1 },
  { name: '汤类', icon: '', sort: 2 },
  { name: '主食', icon: '', sort: 3 },
  { name: '面食', icon: '', sort: 4 },
  { name: '凉菜', icon: '', sort: 5 }
];

/**
 * 绑定关系
 * POST /api/relationship/bind
 * 参数: { inviteCode }
 */
export async function bind(ctx: Context) {
  const { userId } = ctx.state.user;
  const { inviteCode } = ctx.request.body as { inviteCode?: string };
  if (!inviteCode) {
    return error(ctx, Code.PARAM_ERROR, '缺少 inviteCode 参数');
  }

  // 检查是否已绑定
  const existing = db.prepare(
    'SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?'
  ).get(userId, userId) as any;
  if (existing) {
    return error(ctx, Code.ALREADY_BOUND, '您已绑定关系，请先解除');
  }

  // 查找邀请人
  const partner = db.prepare('SELECT id, nickname, avatar_url FROM users WHERE invite_code = ?').get(inviteCode) as any;
  if (!partner || partner.id === userId) {
    return error(ctx, Code.NOT_FOUND, '邀请码无效');
  }

  // 检查对方是否已绑定
  const partnerBound = db.prepare(
    'SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?'
  ).get(partner.id, partner.id) as any;
  if (partnerBound) {
    return error(ctx, Code.ALREADY_BOUND, '对方已绑定其他关系');
  }

  const bindDate = new Date().toISOString().slice(0, 10);
  const stmt = db.prepare(
    'INSERT INTO relationships (user_id_1, user_id_2, bind_date) VALUES (?, ?, ?)'
  );
  const result = stmt.run(userId, partner.id, bindDate);
  const relationshipId = result.lastInsertRowid as number;

  // 自动创建 6 个默认分类
  const insertCategory = db.prepare(
    'INSERT INTO categories (name, icon, sort, created_by, relationship_id) VALUES (?, ?, ?, ?, ?)'
  );
  for (const cat of DEFAULT_CATEGORIES) {
    insertCategory.run(cat.name, cat.icon, cat.sort, userId, relationshipId);
  }

  success(ctx, {
    relationshipId,
    partner: {
      id: partner.id,
      nickname: partner.nickname,
      avatarUrl: partner.avatar_url
    },
    bindDate
  });
}

/**
 * 获取关系信息
 * GET /api/relationship/info
 */
export async function getInfo(ctx: Context) {
  const { userId } = ctx.state.user;
  const rel = db.prepare(
    'SELECT * FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?'
  ).get(userId, userId) as any;
  if (!rel) {
    return success(ctx, null);
  }

  const partnerId = rel.user_id_1 === userId ? rel.user_id_2 : rel.user_id_1;
  const partner = db.prepare('SELECT id, nickname, avatar_url FROM users WHERE id = ?').get(partnerId) as any;

  const bindDate = new Date(rel.bind_date);
  const today = new Date();
  const days = Math.floor((today.getTime() - bindDate.getTime()) / (24 * 60 * 60 * 1000));

  success(ctx, {
    relationshipId: rel.id,
    partner: {
      id: partner.id,
      nickname: partner.nickname,
      avatarUrl: partner.avatar_url
    },
    bindDate: rel.bind_date,
    daysTogether: days
  });
}

/**
 * 解除绑定
 * DELETE /api/relationship/unbind
 */
export async function unbind(ctx: Context) {
  const { userId } = ctx.state.user;
  const rel = db.prepare(
    'SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?'
  ).get(userId, userId) as any;
  if (!rel) {
    return error(ctx, Code.NOT_FOUND, '未绑定关系');
  }

  db.prepare('DELETE FROM order_dishes WHERE order_id IN (SELECT id FROM orders WHERE relationship_id = ?)').run(rel.id);
  db.prepare('DELETE FROM orders WHERE relationship_id = ?').run(rel.id);
  db.prepare('DELETE FROM dishes WHERE relationship_id = ?').run(rel.id);
  db.prepare('DELETE FROM categories WHERE relationship_id = ?').run(rel.id);
  db.prepare('DELETE FROM relationships WHERE id = ?').run(rel.id);

  success(ctx, null);
}
