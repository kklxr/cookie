/**
 * 首页 - 三餐四季点菜小程序
 * 包含：问候语、关系信息、今日点菜、快捷操作、本月统计
 */

import { request } from '../../utils/request';

const app = getApp<IAppOption>();

/** 默认头像占位（灰色圆形，避免空头像报错） */
const DEFAULT_AVATAR =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iI0RFRERFQiIvPjwvc3ZnPg==';

/** 关系信息 API 响应 */
interface IRelationshipRes {
  partner: { id: number; nickname: string; avatarUrl: string };
  bindDate: string;
  days: number;
}

/** 今日点菜 API 响应 */
interface ITodayOrdersRes {
  hasOrder: boolean;
  orders: IOrder[];
}

/** 统计 API 响应 */
interface IStatsRes {
  monthOrderCount: number;
  totalDishCount: number;
  topDishes: Array<{ name: string; count: number }>;
}

Page({
  data: {
    /** 根据时间段变化的问候语 */
    greeting: '',
    /** 当前用户信息 */
    userInfo: {} as IUserInfo,
    /** 绑定关系信息（含对方信息、绑定天数） */
    relationship: {
      partner: { id: 0, nickname: 'TA', avatarUrl: DEFAULT_AVATAR },
      bindDate: '',
      days: 0
    } as IRelationship,
    /** 今日点菜列表 */
    todayOrders: [] as IOrder[],
    /** 今日是否已点菜 */
    hasOrder: false,
    /** 本月统计 */
    stats: {
      monthOrderCount: 0,
      totalDishCount: 0,
      topDishes: [] as Array<{ name: string; count: number }>
    } as IStatsRes
  },

  onLoad() {
    // 设置初始问候语
    this.setData({ greeting: this.getGreeting() });
  },

  onShow() {
    // 检查 token，无 token 则跳转登录
    const token = app.globalData.token || wx.getStorageSync('token');
    if (!token) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    app.globalData.token = token;

    // 更新问候语（根据当前时间段）
    this.setData({ greeting: this.getGreeting() });

    // 同步用户信息到页面（无头像时使用默认占位）
    const userInfo = app.globalData.userInfo;
    this.setData({
      userInfo: userInfo
        ? { ...userInfo, avatarUrl: userInfo.avatarUrl || DEFAULT_AVATAR }
        : { nickname: '我', avatarUrl: DEFAULT_AVATAR } as IUserInfo
    });

    // 拉取数据：关系信息、今日点菜、统计
    this.fetchData();
  },

  /**
   * 拉取首页所需数据
   */
  async fetchData() {
    try {
      await Promise.all([
        this.fetchRelationship(),
        this.fetchTodayOrders(),
        this.fetchStats()
      ]);
    } catch (e) {
      // 请求失败时静默处理，部分数据可能仍可用
      console.error('首页数据拉取失败', e);
    }
  },

  /**
   * 获取关系信息
   */
  async fetchRelationship() {
    try {
      const res = await request<IRelationshipRes>({
        url: '/api/relationship/info',
        method: 'GET'
      });
      if (res.data && res.data.partner) {
        this.setData({
          relationship: {
            id: 0,
            partner: {
              ...res.data.partner,
              avatarUrl: res.data.partner.avatarUrl || DEFAULT_AVATAR
            },
            bindDate: res.data.bindDate || '',
            days: res.data.days || 0
          }
        });
      }
    } catch (_) {
      // 未绑定关系时接口可能失败，保持默认
    }
  },

  /**
   * 获取今日点菜
   */
  async fetchTodayOrders() {
    try {
      const res = await request<ITodayOrdersRes>({
        url: '/api/orders/today',
        method: 'GET'
      });
      this.setData({
        hasOrder: res.data?.hasOrder ?? false,
        todayOrders: res.data?.orders ?? []
      });
    } catch (_) {
      this.setData({ hasOrder: false, todayOrders: [] });
    }
  },

  /**
   * 获取本月统计
   */
  async fetchStats() {
    try {
      const res = await request<IStatsRes>({
        url: '/api/orders/stats',
        method: 'GET'
      });
      if (res.data) {
        this.setData({
          stats: {
            monthOrderCount: res.data.monthOrderCount ?? 0,
            totalDishCount: res.data.totalDishCount ?? 0,
            topDishes: res.data.topDishes ?? []
          }
        });
      }
    } catch (_) {
      // 统计接口失败不影响主流程
    }
  },

  /**
   * 根据当前时间返回问候语
   * @returns 早上好/中午好/下午好/晚上好
   */
  getGreeting(): string {
    const h = new Date().getHours();
    let period = '下午';
    if (h >= 5 && h < 9) period = '早上';
    else if (h >= 9 && h < 12) period = '中午';
    else if (h >= 12 && h < 18) period = '下午';
    else period = '晚上';
    return `${period}好，一起吃点什么？`;
  },

  /** 跳转点菜页（Tab 页用 switchTab） */
  goToOrder() {
    wx.switchTab({ url: '/pages/order/order' });
  },

  /** 跳转个人中心 */
  goToProfile() {
    wx.navigateTo({ url: '/pages/profile/profile' });
  },

  /** 跳转绑定关系 */
  goToBindRelation() {
    wx.navigateTo({ url: '/pages/bindRelation/bindRelation' });
  },

  /** 跳转最近点菜（历史，Tab页用switchTab） */
  goToHistory() {
    wx.switchTab({ url: '/pages/history/history' });
  },

  /** 跳转订阅通知（若暂无此页可后续补充） */
  goToNotify() {
    wx.showToast({ title: '敬请期待', icon: 'none' });
  }
});
