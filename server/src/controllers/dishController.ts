/**
 * 菜品控制器
 * 菜品的增删改查，分组查询
 */
import { Context } from 'koa';
import db from '../models';
import { success, error, Code } from '../utils/response';

/**
 * 获取菜品列表（分页）
 * GET /api/dishes?categoryId=&keyword=&page=1&pageSize=20
 */
export async function list(ctx: Context) {
  const { userId } = ctx.state.user;
  const { categoryId, keyword, page = 1, pageSize = 20 } = ctx.query;

  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return success(ctx, { list: [], total: 0 });
  }

  let sql = 'SELECT d.*, c.name as category_name FROM dishes d LEFT JOIN categories c ON d.category_id = c.id WHERE d.relationship_id = ?';
  let countSql = 'SELECT COUNT(*) as total FROM dishes d WHERE d.relationship_id = ?';
  const params: any[] = [rel.id];
  const countParams: any[] = [rel.id];

  if (categoryId) {
    sql += ' AND d.category_id = ?';
    countSql += ' AND d.category_id = ?';
    params.push(categoryId);
    countParams.push(categoryId);
  }
  if (keyword) {
    const kw = `%${keyword}%`;
    sql += ' AND (d.name LIKE ? OR d.tag LIKE ?)';
    countSql += ' AND (d.name LIKE ? OR d.tag LIKE ?)';
    params.push(kw, kw);
    countParams.push(kw, kw);
  }

  const countResult = db.prepare(countSql).get(...countParams) as any;
  const total = countResult?.total ?? 0;
  const offset = (Math.max(1, parseInt(String(page))) - 1) * Math.max(1, Math.min(100, parseInt(String(pageSize))));
  sql += ' ORDER BY d.order_count DESC, d.id DESC LIMIT ? OFFSET ?';
  params.push(parseInt(String(pageSize)) || 20, offset);

  const dishes = db.prepare(sql).all(...params) as any[];
  success(ctx, {
    list: dishes.map(d => ({
      id: d.id,
      name: d.name,
      categoryId: d.category_id,
      categoryName: d.category_name,
      imageUrl: d.image_url,
      tag: d.tag,
      orderCount: d.order_count,
      createdAt: d.created_at
    })),
    total
  });
}

/**
 * 按分类分组获取全部菜品（点菜页用）
 * GET /api/dishes/grouped
 * 菜品按 order_count 降序
 */
export async function grouped(ctx: Context) {
  const { userId } = ctx.state.user;
  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return success(ctx, []);
  }

  const categories = db.prepare(
    'SELECT id, name, icon, sort FROM categories WHERE relationship_id = ? ORDER BY sort ASC, id ASC'
  ).all(rel.id) as any[];

  const result = [];
  for (const cat of categories) {
    const dishes = db.prepare(
      'SELECT id, name, image_url, tag, order_count FROM dishes WHERE category_id = ? ORDER BY order_count DESC, id ASC'
    ).all(cat.id) as any[];
    result.push({
      categoryId: cat.id,
      categoryName: cat.name,
      categoryIcon: cat.icon,
      sort: cat.sort,
      dishes: dishes.map(d => ({
        id: d.id,
        name: d.name,
        imageUrl: d.image_url,
        tag: d.tag,
        orderCount: d.order_count
      }))
    });
  }

  success(ctx, result);
}

/**
 * 添加菜品
 * POST /api/dishes
 * 参数: { name, categoryId, imageUrl?, tag? }
 */
export async function create(ctx: Context) {
  const { userId } = ctx.state.user;
  const { name, categoryId, imageUrl, tag } = ctx.request.body as { name?: string; categoryId?: number; imageUrl?: string; tag?: string };
  if (!name || !categoryId) {
    return error(ctx, Code.PARAM_ERROR, '缺少 name 或 categoryId 参数');
  }

  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return error(ctx, Code.NOT_FOUND, '请先绑定关系');
  }

  const cat = db.prepare('SELECT id FROM categories WHERE id = ? AND relationship_id = ?').get(categoryId, rel.id) as any;
  if (!cat) {
    return error(ctx, Code.NOT_FOUND, '分类不存在');
  }

  const stmt = db.prepare(
    'INSERT INTO dishes (name, category_id, image_url, tag, created_by, relationship_id) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const result = stmt.run(name, categoryId, imageUrl || '', tag || '', userId, rel.id);
  const dish = db.prepare('SELECT * FROM dishes WHERE id = ?').get(result.lastInsertRowid) as any;
  success(ctx, {
    id: dish.id,
    name: dish.name,
    categoryId: dish.category_id,
    imageUrl: dish.image_url,
    tag: dish.tag,
    orderCount: dish.order_count,
    createdAt: dish.created_at
  });
}

/**
 * 更新菜品
 * PUT /api/dishes/:id
 */
export async function update(ctx: Context) {
  const { userId } = ctx.state.user;
  const id = parseInt(ctx.params.id);
  const { name, categoryId, imageUrl, tag } = ctx.request.body as { name?: string; categoryId?: number; imageUrl?: string; tag?: string };

  if (isNaN(id)) {
    return error(ctx, Code.PARAM_ERROR, '无效的菜品 ID');
  }

  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return error(ctx, Code.NOT_FOUND, '请先绑定关系');
  }

  const dish = db.prepare('SELECT * FROM dishes WHERE id = ? AND relationship_id = ?').get(id, rel.id) as any;
  if (!dish) {
    return error(ctx, Code.NOT_FOUND, '菜品不存在');
  }

  const updates: string[] = [];
  const values: any[] = [];
  if (name !== undefined) { updates.push('name = ?'); values.push(name); }
  if (categoryId !== undefined) {
    const cat = db.prepare('SELECT id FROM categories WHERE id = ? AND relationship_id = ?').get(categoryId, rel.id) as any;
    if (!cat) return error(ctx, Code.NOT_FOUND, '分类不存在');
    updates.push('category_id = ?'); values.push(categoryId);
  }
  if (imageUrl !== undefined) { updates.push('image_url = ?'); values.push(imageUrl); }
  if (tag !== undefined) { updates.push('tag = ?'); values.push(tag); }

  if (updates.length > 0) {
    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    db.prepare(`UPDATE dishes SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  }

  const updated = db.prepare('SELECT * FROM dishes WHERE id = ?').get(id) as any;
  success(ctx, {
    id: updated.id,
    name: updated.name,
    categoryId: updated.category_id,
    imageUrl: updated.image_url,
    tag: updated.tag,
    orderCount: updated.order_count,
    updatedAt: updated.updated_at
  });
}

/**
 * 删除菜品
 * DELETE /api/dishes/:id
 */
export async function remove(ctx: Context) {
  const { userId } = ctx.state.user;
  const id = parseInt(ctx.params.id);
  if (isNaN(id)) {
    return error(ctx, Code.PARAM_ERROR, '无效的菜品 ID');
  }

  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return error(ctx, Code.NOT_FOUND, '请先绑定关系');
  }

  const dish = db.prepare('SELECT id FROM dishes WHERE id = ? AND relationship_id = ?').get(id, rel.id) as any;
  if (!dish) {
    return error(ctx, Code.NOT_FOUND, '菜品不存在');
  }

  db.prepare('DELETE FROM order_dishes WHERE dish_id = ?').run(id);
  db.prepare('DELETE FROM dishes WHERE id = ?').run(id);
  success(ctx, null);
}
