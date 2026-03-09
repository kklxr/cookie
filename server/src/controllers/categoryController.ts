/**
 * 分类控制器
 * 分类的增删查
 */
import { Context } from 'koa';
import db from '../models';
import { success, error, Code } from '../utils/response';

/**
 * 获取当前关系的分类列表
 * GET /api/categories
 */
export async function list(ctx: Context) {
  const { userId } = ctx.state.user;
  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return success(ctx, []);
  }

  const categories = db.prepare(
    'SELECT id, name, icon, sort, created_at FROM categories WHERE relationship_id = ? ORDER BY sort ASC, id ASC'
  ).all(rel.id) as any[];

  success(ctx, categories.map(c => ({
    id: c.id,
    name: c.name,
    icon: c.icon,
    sort: c.sort,
    createdAt: c.created_at
  })));
}

/**
 * 添加分类
 * POST /api/categories
 * 参数: { name, icon?, sort? }
 */
export async function create(ctx: Context) {
  const { userId } = ctx.state.user;
  const { name, icon, sort } = ctx.request.body as { name?: string; icon?: string; sort?: number };
  if (!name) {
    return error(ctx, Code.PARAM_ERROR, '缺少 name 参数');
  }

  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return error(ctx, Code.NOT_FOUND, '请先绑定关系');
  }

  const sortVal = sort ?? 0;
  const stmt = db.prepare(
    'INSERT INTO categories (name, icon, sort, created_by, relationship_id) VALUES (?, ?, ?, ?, ?)'
  );
  const result = stmt.run(name, icon || '', sortVal, userId, rel.id);
  const cat = db.prepare('SELECT id, name, icon, sort, created_at FROM categories WHERE id = ?').get(result.lastInsertRowid) as any;
  success(ctx, {
    id: cat.id,
    name: cat.name,
    icon: cat.icon,
    sort: cat.sort,
    createdAt: cat.created_at
  });
}

/**
 * 删除分类
 * DELETE /api/categories/:id
 */
export async function remove(ctx: Context) {
  const { userId } = ctx.state.user;
  const id = parseInt(ctx.params.id);
  if (isNaN(id)) {
    return error(ctx, Code.PARAM_ERROR, '无效的分类 ID');
  }

  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return error(ctx, Code.NOT_FOUND, '请先绑定关系');
  }

  const cat = db.prepare('SELECT id FROM categories WHERE id = ? AND relationship_id = ?').get(id, rel.id) as any;
  if (!cat) {
    return error(ctx, Code.NOT_FOUND, '分类不存在');
  }

  // 检查是否有菜品
  const dishCount = db.prepare('SELECT COUNT(*) as c FROM dishes WHERE category_id = ?').get(id) as any;
  if (dishCount.c > 0) {
    return error(ctx, Code.OPERATION_FAILED, '该分类下还有菜品，请先删除或移出');
  }

  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  success(ctx, null);
}
