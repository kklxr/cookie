/**
 * 点菜订单控制器
 * 提交点菜、今日、历史、删除、统计
 */
import { Context } from 'koa';
import db from '../models';
import { success, error, Code } from '../utils/response';

/**
 * 提交点菜
 * POST /api/orders
 * 参数: { dishes: [{ dishId, quantity }], comment?, mealType? }
 * 提交后更新各菜品的 order_count
 */
export async function create(ctx: Context) {
  const { userId } = ctx.state.user;
  const { dishes, comment, mealType } = ctx.request.body as {
    dishes?: Array<{ dishId: number; quantity: number }>;
    comment?: string;
    mealType?: string;
  };

  if (!dishes || !Array.isArray(dishes) || dishes.length === 0) {
    return error(ctx, Code.PARAM_ERROR, '请选择菜品');
  }

  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return error(ctx, Code.NOT_FOUND, '请先绑定关系');
  }

  const insertOrder = db.prepare(
    'INSERT INTO orders (user_id, relationship_id, meal_type, comment) VALUES (?, ?, ?, ?)'
  );
  const insertOrderDish = db.prepare(
    'INSERT INTO order_dishes (order_id, dish_id, quantity) VALUES (?, ?, ?)'
  );
  const updateDishCount = db.prepare(
    'UPDATE dishes SET order_count = order_count + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND relationship_id = ?'
  );

  const transaction = db.transaction(() => {
    const result = insertOrder.run(userId, rel.id, mealType || 'other', comment || '');
    const orderId = result.lastInsertRowid as number;

    for (const item of dishes) {
      const { dishId, quantity } = item;
      const qty = Math.max(1, quantity || 1);
      const dish = db.prepare('SELECT id FROM dishes WHERE id = ? AND relationship_id = ?').get(dishId, rel.id) as any;
      if (dish) {
        insertOrderDish.run(orderId, dishId, qty);
        updateDishCount.run(qty, dishId, rel.id);
      }
    }

    return orderId;
  });

  const orderId = transaction();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
  success(ctx, {
    id: order.id,
    userId: order.user_id,
    relationshipId: order.relationship_id,
    mealType: order.meal_type,
    comment: order.comment,
    createdAt: order.created_at
  });
}

/**
 * 获取今日所有点菜记录
 * GET /api/orders/today
 */
export async function today(ctx: Context) {
  const { userId } = ctx.state.user;
  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return success(ctx, []);
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const orders = db.prepare(
    `SELECT o.*, u.nickname as user_nickname, u.avatar_url as user_avatar
     FROM orders o
     LEFT JOIN users u ON o.user_id = u.id
     WHERE o.relationship_id = ? AND date(o.created_at) = ?
     ORDER BY o.created_at DESC`
  ).all(rel.id, todayStr) as any[];

  const result = [];
  for (const o of orders) {
    const orderDishes = db.prepare(
      `SELECT od.dish_id, od.quantity, d.name as dish_name, d.image_url
       FROM order_dishes od
       LEFT JOIN dishes d ON od.dish_id = d.id
       WHERE od.order_id = ?`
    ).all(o.id) as any[];
    result.push({
      id: o.id,
      userId: o.user_id,
      userName: o.user_nickname,
      userAvatar: o.user_avatar,
      mealType: o.meal_type,
      comment: o.comment,
      dishCount: orderDishes.reduce((sum: number, d: any) => sum + d.quantity, 0),
      createdAt: o.created_at,
      dishes: orderDishes.map(d => ({
        id: d.dish_id,
        name: d.dish_name,
        imageUrl: d.image_url,
        quantity: d.quantity
      }))
    });
  }

  success(ctx, { hasOrder: result.length > 0, orders: result });
}

/**
 * 获取历史记录
 * GET /api/orders/history?page=1&pageSize=20
 */
export async function history(ctx: Context) {
  const { userId } = ctx.state.user;
  const { page = 1, pageSize = 20 } = ctx.query;
  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return success(ctx, { list: [], total: 0 });
  }

  const totalResult = db.prepare('SELECT COUNT(*) as total FROM orders WHERE relationship_id = ?').get(rel.id) as any;
  const total = totalResult?.total ?? 0;
  const offset = (Math.max(1, parseInt(String(page))) - 1) * Math.max(1, Math.min(100, parseInt(String(pageSize))));
  const limit = parseInt(String(pageSize)) || 20;

  const orders = db.prepare(
    `SELECT o.*, u.nickname as user_nickname
     FROM orders o
     LEFT JOIN users u ON o.user_id = u.id
     WHERE o.relationship_id = ?
     ORDER BY o.created_at DESC
     LIMIT ? OFFSET ?`
  ).all(rel.id, limit, offset) as any[];

  const list = [];
  for (const o of orders) {
    const orderDishes = db.prepare(
      `SELECT od.dish_id, od.quantity, d.name as dish_name, d.image_url
       FROM order_dishes od
       LEFT JOIN dishes d ON od.dish_id = d.id
       WHERE od.order_id = ?`
    ).all(o.id) as any[];
    list.push({
      id: o.id,
      userId: o.user_id,
      userName: o.user_nickname,
      mealType: o.meal_type,
      comment: o.comment,
      dishCount: orderDishes.reduce((sum: number, d: any) => sum + d.quantity, 0),
      createdAt: o.created_at,
      dishes: orderDishes.map(d => ({
        id: d.dish_id,
        name: d.dish_name,
        imageUrl: d.image_url,
        quantity: d.quantity
      }))
    });
  }

  success(ctx, { list, total });
}

/**
 * 删除点菜记录
 * DELETE /api/orders/:id
 */
export async function remove(ctx: Context) {
  const { userId } = ctx.state.user;
  const id = parseInt(ctx.params.id);
  if (isNaN(id)) {
    return error(ctx, Code.PARAM_ERROR, '无效的订单 ID');
  }

  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return error(ctx, Code.NOT_FOUND, '请先绑定关系');
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND relationship_id = ?').get(id, rel.id) as any;
  if (!order) {
    return error(ctx, Code.NOT_FOUND, '订单不存在');
  }

  // 回退菜品 order_count
  const orderDishes = db.prepare('SELECT dish_id, quantity FROM order_dishes WHERE order_id = ?').all(id) as any[];
  const updateDish = db.prepare(
    'UPDATE dishes SET order_count = order_count - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND relationship_id = ?'
  );
  for (const od of orderDishes) {
    updateDish.run(od.quantity, od.dish_id, rel.id);
  }

  db.prepare('DELETE FROM order_dishes WHERE order_id = ?').run(id);
  db.prepare('DELETE FROM orders WHERE id = ?').run(id);
  success(ctx, null);
}

/**
 * 获取本月统计
 * GET /api/orders/stats
 */
export async function stats(ctx: Context) {
  const { userId } = ctx.state.user;
  const rel = db.prepare('SELECT id FROM relationships WHERE user_id_1 = ? OR user_id_2 = ?').get(userId, userId) as any;
  if (!rel) {
    return success(ctx, { totalOrders: 0, ordersByMealType: {}, topDishes: [] });
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`;

  const totalResult = db.prepare(
    `SELECT COUNT(*) as total FROM orders WHERE relationship_id = ? AND created_at >= ?`
  ).get(rel.id, monthStart) as any;
  const totalOrders = totalResult?.total ?? 0;

  const mealTypeResult = db.prepare(
    `SELECT meal_type, COUNT(*) as cnt FROM orders WHERE relationship_id = ? AND created_at >= ? GROUP BY meal_type`
  ).all(rel.id, monthStart) as any[];
  const ordersByMealType: Record<string, number> = {};
  for (const r of mealTypeResult) {
    ordersByMealType[r.meal_type] = r.cnt;
  }

  const topDishesResult = db.prepare(
    `SELECT od.dish_id, d.name, SUM(od.quantity) as total_qty
     FROM order_dishes od
     JOIN orders o ON od.order_id = o.id
     JOIN dishes d ON od.dish_id = d.id
     WHERE o.relationship_id = ? AND o.created_at >= ?
     GROUP BY od.dish_id
     ORDER BY total_qty DESC
     LIMIT 10`
  ).all(rel.id, monthStart) as any[];

  const topDishes = topDishesResult.map(d => ({
    dishId: d.dish_id,
    dishName: d.name,
    totalQuantity: d.total_qty
  }));

  success(ctx, {
    totalOrders,
    ordersByMealType,
    topDishes,
    month: `${year}-${String(month).padStart(2, '0')}`
  });
}
