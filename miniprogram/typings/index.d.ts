/**
 * 三餐四季 - 全局类型定义
 */

interface IAppOption {
  globalData: {
    userInfo: IUserInfo | null;
    token: string;
    baseUrl: string;
  };
  getUserInfo(): void;
  login(): Promise<any>;
}

interface IUserInfo {
  id: number;
  nickname: string;
  avatarUrl: string;
  inviteCode: string;
  hasRelationship?: boolean;
}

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

/** 分类 */
interface ICategory {
  id: number;
  name: string;
  icon: string;
  sort: number;
}

interface IOrderDish {
  id: number;
  name: string;
  imageUrl: string;
  quantity: number;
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
  /** 展示用：当前选中数量，0 表示未选 */
  selectedQuantity?: number;
}

/** 分组菜品（按分类） */
interface IDishGrouped {
  categoryId: number;
  categoryName: string;
  categoryIcon: string;
  dishes: IDish[];
}
