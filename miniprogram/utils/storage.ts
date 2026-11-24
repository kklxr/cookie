/**
 * 本地数据层 - 三餐四季
 *
 * 项目暂时不做后端，所有数据都放在小程序本地 Storage 里：
 *
 *   wx.setStorageSync / wx.getStorageSync  ->  存对象（分类、菜品、点菜记录、用户资料）
 *   FileSystemManager.saveFileSync        ->  存图片文件（见 utils/file.ts）
 *
 * 页面只调用这里的函数，不直接碰 wx.getStorageSync，
 * 这样以后要接后端时，只需要把本文件的实现换成 wx.request 即可。
 */

import { SEED_CATEGORIES } from './seed';
import { removeLocalFile } from './file';

/** Storage 键名（统一 sf_ 前缀，避免和其它小程序数据冲突） */
const KEYS = {
  VERSION: 'sf_data_version',
  USER: 'sf_user',
  CATEGORIES: 'sf_categories',
  DISHES: 'sf_dishes',
  ORDERS: 'sf_orders',
  SEQ: 'sf_seq',
};

/** 数据结构版本：以后改字段结构时 +1，并在这里补迁移逻辑 */
const DATA_VERSION = 1;

/**
 * 默认昵称：留空表示"尚未设置"
 * 页面展示时再兜底成「我」（见 home.wxml / profile.wxml），
 * 这样首页才能用「昵称和头像都为空」判断是不是首次使用。
 */
const DEFAULT_NICKNAME = '';

/** 新增菜品/点菜的入参 */
export interface IDishInput {
  name: string;
  categoryId: number;
  imageUrl?: string;
  tag?: string;
}

/** 提交点菜的入参（mealType 取值：breakfast / lunch / dinner / other） */
export interface IOrderInput {
  dishes: Array<{ dishId: number; quantity: number }>;
  comment?: string;
  mealType?: string;
}

/** 当前时间 ISO 字符串 */
function nowIso(): string {
  return new Date().toISOString();
}

/** 读取 Storage，读不到时返回兜底值 */
function readValue<T>(key: string, fallback: T): T {
  try {
    const value = wx.getStorageSync(key);
    if (value === '' || value === null || value === undefined) return fallback;
    return value as T;
  } catch (e) {
    console.error(`[storage] 读取 ${key} 失败`, e);
    return fallback;
  }
}

/** 写入 Storage */
function writeValue(key: string, value: unknown): void {
  try {
    wx.setStorageSync(key, value);
  } catch (e) {
    console.error(`[storage] 写入 ${key} 失败`, e);
    wx.showToast({ title: '本地存储写入失败', icon: 'none' });
  }
}

/** 生成自增 id（分类、菜品、点菜记录共用一个序列，保证全局唯一） */
function nextId(): number {
  const id = readValue<number>(KEYS.SEQ, 10000) + 1;
  writeValue(KEYS.SEQ, id);
  return id;
}

/** 读取菜品原始列表（不做任何加工） */
function readDishes(): IDish[] {
  return readValue<IDish[]>(KEYS.DISHES, []);
}

/** 写入菜品列表 */
function writeDishes(list: IDish[]): void {
  writeValue(KEYS.DISHES, list);
}

/** 读点菜记录 */
function readOrders(): IOrder[] {
  return readValue<IOrder[]>(KEYS.ORDERS, []);
}

/** 写点菜记录 */
function writeOrders(list: IOrder[]): void {
  writeValue(KEYS.ORDERS, list);
}

/** 写入示例分类和示例菜品，并清空点菜记录 */
function seedData(): void {
  const categories: ICategory[] = [];
  const dishes: IDish[] = [];

  SEED_CATEGORIES.forEach((seed, index) => {
    const category: ICategory = {
      id: nextId(),
      name: seed.name,
      icon: seed.icon,
      sort: index,
    };
    categories.push(category);

    seed.dishes.forEach((item) => {
      dishes.push({
        id: nextId(),
        name: item.name,
        categoryId: category.id,
        imageUrl: '',
        tag: item.tag || '',
        orderCount: 0,
        createdAt: nowIso(),
      });
    });
  });

  writeValue(KEYS.CATEGORIES, categories);
  writeDishes(dishes);
  writeOrders([]);
}

/**
 * 初始化本地数据
 * App.onLaunch 里调用一次：首次打开时写入示例分类/菜品
 */
export function initStorage(): void {
  const version = readValue<number>(KEYS.VERSION, 0);
  if (version === DATA_VERSION) return;

  seedData();
  writeValue(KEYS.USER, {
    nickname: DEFAULT_NICKNAME,
    avatarUrl: '',
    createdAt: nowIso(),
  } as IUserInfo);
  writeValue(KEYS.VERSION, DATA_VERSION);
}

/* ==================== 用户资料 ==================== */

/** 读取用户资料 */
export function getUserInfo(): IUserInfo {
  return readValue<IUserInfo>(KEYS.USER, {
    nickname: DEFAULT_NICKNAME,
    avatarUrl: '',
    createdAt: nowIso(),
  });
}

/**
 * 更新用户资料（只传要改的字段）
 * @param patch 需要修改的字段
 */
export function updateUserInfo(patch: Partial<IUserInfo>): IUserInfo {
  const next: IUserInfo = { ...getUserInfo(), ...patch };
  writeValue(KEYS.USER, next);
  return next;
}

/* ==================== 分类 ==================== */

/** 读取分类列表（按 sort 升序） */
export function listCategories(): ICategory[] {
  return readValue<ICategory[]>(KEYS.CATEGORIES, []).slice().sort((a, b) => a.sort - b.sort);
}

/* ==================== 菜品 ==================== */

/** 给菜品补上分类名称，供页面直接展示 */
function withCategoryName(dish: IDish, categories: ICategory[]): IDish {
  const category = categories.find((item) => item.id === dish.categoryId);
  return { ...dish, categoryName: category ? category.name : '未分类' };
}

/**
 * 查询菜品列表
 * @param filter.categoryId 按分类过滤，不传或传 0 表示全部
 * @param filter.keyword 按菜名/标签模糊搜索
 */
export function listDishes(filter?: { categoryId?: number; keyword?: string }): IDish[] {
  const categories = listCategories();
  let list = readDishes();

  const categoryId = filter && filter.categoryId ? filter.categoryId : 0;
  if (categoryId) {
    list = list.filter((dish) => dish.categoryId === categoryId);
  }

  const keyword = filter && filter.keyword ? filter.keyword.trim().toLowerCase() : '';
  if (keyword) {
    list = list.filter(
      (dish) =>
        dish.name.toLowerCase().indexOf(keyword) >= 0 ||
        (dish.tag || '').toLowerCase().indexOf(keyword) >= 0
    );
  }

  return list
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((dish) => withCategoryName(dish, categories));
}

/** 按分类分组查询菜品（点菜页左右分栏用） */
export function groupDishes(): IDishGrouped[] {
  const categories = listCategories();
  const dishes = listDishes();
  return categories.map((category) => ({
    categoryId: category.id,
    categoryName: category.name,
    categoryIcon: category.icon,
    dishes: dishes.filter((dish) => dish.categoryId === category.id),
  }));
}

/** 新增菜品 */
export function addDish(input: IDishInput): IDish {
  const list = readDishes();
  const dish: IDish = {
    id: nextId(),
    name: input.name.trim(),
    categoryId: input.categoryId,
    imageUrl: input.imageUrl || '',
    tag: (input.tag || '').trim(),
    orderCount: 0,
    createdAt: nowIso(),
  };
  list.push(dish);
  writeDishes(list);
  return withCategoryName(dish, listCategories());
}

/**
 * 更新菜品（只传要改的字段）
 * 图片被替换时，顺手删掉旧图片文件，避免本地空间越用越多
 */
export function updateDish(id: number, patch: Partial<IDishInput>): void {
  const list = readDishes();
  const index = list.findIndex((dish) => dish.id === id);
  if (index < 0) return;

  const old = list[index];
  const imageUrl = patch.imageUrl === undefined ? old.imageUrl : patch.imageUrl;
  if (old.imageUrl && imageUrl && imageUrl !== old.imageUrl) {
    removeLocalFile(old.imageUrl);
  }

  list[index] = {
    ...old,
    name: patch.name === undefined ? old.name : patch.name.trim(),
    categoryId: patch.categoryId === undefined ? old.categoryId : patch.categoryId,
    imageUrl,
    tag: patch.tag === undefined ? old.tag : patch.tag.trim(),
  };
  writeDishes(list);
}

/** 删除菜品，同时删除它的本地图片文件 */
export function deleteDish(id: number): void {
  const list = readDishes();
  const target = list.find((dish) => dish.id === id);
  if (!target) return;

  writeDishes(list.filter((dish) => dish.id !== id));
  if (target.imageUrl) removeLocalFile(target.imageUrl);
}

/* ==================== 点菜记录 ==================== */

/**
 * 提交点菜：记录下单时的菜名/图片快照，并累加菜品的被点次数
 * @returns 新生成的记录；没有有效菜品时返回 null
 */
export function addOrder(input: IOrderInput): IOrder | null {
  const dishes = readDishes();
  const orderDishes: IOrderDish[] = [];

  input.dishes.forEach((item) => {
    const dish = dishes.find((d) => d.id === item.dishId);
    if (!dish) return;
    orderDishes.push({
      id: dish.id,
      name: dish.name,
      imageUrl: dish.imageUrl,
      quantity: item.quantity,
    });
  });

  if (orderDishes.length === 0) return null;

  // 被点次数 +1（按「点过几次」统计，不按份数）
  writeDishes(
    dishes.map((dish) =>
      orderDishes.some((item) => item.id === dish.id)
        ? { ...dish, orderCount: dish.orderCount + 1 }
        : dish
    )
  );

  const order: IOrder = {
    id: nextId(),
    mealType: input.mealType || 'lunch',
    dishes: orderDishes,
    comment: (input.comment || '').trim(),
    dishCount: orderDishes.reduce((sum, item) => sum + item.quantity, 0),
    createdAt: nowIso(),
  };

  const orders = readOrders();
  orders.unshift(order);
  writeOrders(orders);
  return order;
}

/** 全部点菜记录（按时间倒序） */
export function listOrders(): IOrder[] {
  return readOrders()
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/** 今日点菜记录（按时间倒序） */
export function listTodayOrders(): IOrder[] {
  const today = new Date();
  return listOrders().filter((order) => {
    const date = new Date(order.createdAt);
    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate()
    );
  });
}

/** 删除一条点菜记录 */
export function deleteOrder(id: number): void {
  writeOrders(readOrders().filter((order) => order.id !== id));
}

/* ==================== 统计 ==================== */

/** 首页/个人中心统计 */
export function getStats(): IStats {
  const orders = listOrders();
  const now = new Date();

  const monthOrderCount = orders.filter((order) => {
    const date = new Date(order.createdAt);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }).length;

  // 统计每道菜被点过多少次
  const counter: Record<string, number> = {};
  orders.forEach((order) => {
    order.dishes.forEach((dish) => {
      counter[dish.name] = (counter[dish.name] || 0) + 1;
    });
  });
  const topDishes = Object.keys(counter)
    .map((name) => ({ name, count: counter[name] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  return {
    monthOrderCount,
    totalOrderCount: orders.length,
    totalDishCount: readDishes().length,
    topDishes,
  };
}

/* ==================== 重置 ==================== */

/**
 * 清空并恢复示例数据（个人中心「清空本地数据」用）
 * 会同时删掉菜品图片文件，避免留下孤儿文件
 */
export function resetAllData(): void {
  readDishes().forEach((dish) => {
    if (dish.imageUrl) removeLocalFile(dish.imageUrl);
  });
  const user = getUserInfo();
  if (user.avatarUrl) removeLocalFile(user.avatarUrl);

  seedData();
  writeValue(KEYS.USER, {
    nickname: DEFAULT_NICKNAME,
    avatarUrl: '',
    createdAt: nowIso(),
  } as IUserInfo);
}
