/// <reference path="./types/index.d.ts" />

/**
 * 全局类型定义 - 三餐四季点菜小程序
 *
 * 本项目没有后端，所有数据都存在本地 Storage 中，
 * 所以类型里不再有 token、邀请码、绑定关系等需要服务端的概念。
 */

/** App 应用配置 */
interface IAppOption {
  globalData: {
    /** 当前用户资料（本地） */
    userInfo: IUserInfo;
  };
  /** 从本地存储重新读取用户资料，写入 globalData */
  refreshUserInfo(): void;
}

/** 用户资料（本地存储） */
interface IUserInfo {
  /** 昵称，空字符串表示未设置 */
  nickname: string;
  /** 头像地址：本地持久化文件路径（wxfile://...）或空字符串 */
  avatarUrl: string;
  /** 首次使用时间（ISO 字符串） */
  createdAt: string;
}

/** 菜品分类 */
interface ICategory {
  id: number;
  name: string;
  /** 分类图标，直接用 Emoji */
  icon: string;
  /** 排序值，越小越靠前 */
  sort: number;
}

/** 菜品 */
interface IDish {
  id: number;
  name: string;
  categoryId: number;
  /** 本地图片路径，空字符串表示没有图片 */
  imageUrl: string;
  /** 一句话标签，如"大荔最最爱" */
  tag: string;
  /** 被点过的次数 */
  orderCount: number;
  /** 创建时间（ISO 字符串） */
  createdAt: string;
  /** 展示用：所属分类名称，由数据层拼装 */
  categoryName?: string;
  /** 展示用：当前选中数量，0 表示未选 */
  selectedQuantity?: number;
}

/** 菜品分组（按分类） */
interface IDishGrouped {
  categoryId: number;
  categoryName: string;
  categoryIcon: string;
  dishes: IDish[];
}

/** 订单中的菜品（下单时的快照） */
interface IOrderDish {
  id: number;
  name: string;
  imageUrl: string;
  quantity: number;
}

/** 点菜记录 */
interface IOrder {
  id: number;
  /** 餐次：breakfast / lunch / dinner / other */
  mealType: string;
  dishes: IOrderDish[];
  comment: string;
  /** 总道数 */
  dishCount: number;
  /** 点菜时间（ISO 字符串） */
  createdAt: string;
  /** 展示用：日期文案，如"今天" */
  _dateText?: string;
  /** 展示用：时间文案，如"12:30" */
  _timeText?: string;
  /** 展示用：餐次文案，如"午餐" */
  _mealText?: string;
}

/** 首页/个人中心统计 */
interface IStats {
  /** 本月点菜次数 */
  monthOrderCount: number;
  /** 累计点菜次数 */
  totalOrderCount: number;
  /** 菜品种类数 */
  totalDishCount: number;
  /** 最常点的菜品 */
  topDishes: Array<{ name: string; count: number }>;
}
