/// <reference path="./types/index.d.ts" />

/**
 * 全局类型定义 - 三餐四季点菜小程序
 */

/** App 应用配置 */
interface IAppOption {
  globalData: {
    userInfo: IUserInfo | null;
    token: string;
    baseUrl: string;
  };
  getUserInfo(): void;
  login(): Promise<any>;
}

/** 用户信息 */
interface IUserInfo {
  id: number;
  nickname: string;
  avatarUrl: string;
  inviteCode: string;
  hasRelationship?: boolean;
}

/** 绑定关系 */
interface IRelationship {
  id: number;
  partner: {
    id: number;
    nickname: string;
    avatarUrl: string;
  };
  bindDate: string;
  days: number;
}

/** 菜品分类 */
interface ICategory {
  id: number;
  name: string;
  icon: string;
  sort: number;
}

/** 菜品 */
interface IDish {
  id: number;
  name: string;
  categoryId: number;
  categoryName?: string;
  imageUrl: string;
  tag: string;
  orderCount: number;
}

/** 菜品分组（按分类） */
interface IDishGrouped {
  categoryId: number;
  categoryName: string;
  categoryIcon: string;
  dishes: IDish[];
}

/** 订单中的菜品 */
interface IOrderDish {
  id: number;
  name: string;
  imageUrl: string;
  quantity: number;
}

/** 订单 */
interface IOrder {
  id: number;
  userId: number;
  userName: string;
  userAvatar?: string;
  mealType: string;
  dishes: IOrderDish[];
  comment: string;
  dishCount: number;
  createdAt: string;
}
