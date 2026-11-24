/**
 * 首页 - 三餐四季点菜小程序
 *
 * 数据全部来自本地（utils/storage.ts）：
 *   今日点菜 -> listTodayOrders()
 *   统计信息 -> getStats()
 * 页面不再有 loading/失败态，因为本地读写是同步的。
 */

import { listTodayOrders, getStats, resetAllData } from '../../utils/storage';
import { DEFAULT_AVATAR, getMealText, formatTimeText } from '../../utils/util';

Page({
  data: {
    /** 根据时间段变化的问候语 */
    greeting: '',
    /** 当前用户资料 */
    userInfo: {} as IUserInfo,
    /** 默认头像（没有设置头像时使用） */
    defaultAvatar: DEFAULT_AVATAR,
    /** 今日点菜记录 */
    todayOrders: [] as IOrder[],
    /** 今日是否已点菜 */
    hasOrder: false,
    /** 统计信息 */
    stats: {
      monthOrderCount: 0,
      totalOrderCount: 0,
      totalDishCount: 0,
      topDishes: [],
    } as IStats,
  },

  onLoad() {
    this.setData({ greeting: this.getGreeting() });
  },

  onShow() {
    // 每次显示都重新读一次本地数据，保证从其它页面返回时是最新的
    this.refreshPage();
  },

  /** 刷新页面数据 */
  refreshPage() {
    const app = getApp<IAppOption>();
    app.refreshUserInfo();

    // 首次使用（没头像也没昵称）先去引导页授权，再进首页
    const userInfo = app.globalData.userInfo;
    if (!userInfo.nickname && !userInfo.avatarUrl) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }

    const todayOrders = listTodayOrders().map((order) => ({
      ...order,
      _mealText: getMealText(order.mealType),
      _timeText: formatTimeText(order.createdAt),
    }));

    this.setData({
      greeting: this.getGreeting(),
      userInfo,
      todayOrders,
      hasOrder: todayOrders.length > 0,
      stats: getStats(),
    });
  },

  /**
   * 根据当前时间返回问候语
   */
  getGreeting(): string {
    const hour = new Date().getHours();
    let period = '晚上';
    if (hour >= 5 && hour < 9) period = '早上';
    else if (hour >= 9 && hour < 12) period = '中午';
    else if (hour >= 12 && hour < 18) period = '下午';
    return `${period}好，一起吃点什么？`;
  },

  /** 跳转点菜页（Tab 页用 switchTab） */
  goToOrder() {
    wx.switchTab({ url: '/pages/order/order' });
  },

  /** 跳转菜品库（Tab 页） */
  goToDishes() {
    wx.switchTab({ url: '/pages/dishes/dishes' });
  },

  /** 跳转历史（Tab 页） */
  goToHistory() {
    wx.switchTab({ url: '/pages/history/history' });
  },

  /** 跳转个人中心（非 Tab 页用 navigateTo） */
  goToProfile() {
    wx.navigateTo({ url: '/pages/profile/profile' });
  },

  /** 清空本地数据并恢复示例菜单 */
  clearAllData() {
    wx.showModal({
      title: '清空本地数据',
      content: '菜品、点菜记录和个人资料都会恢复成初始状态，确定继续吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (!res.confirm) return;
        resetAllData();
        this.refreshPage();
        wx.showToast({ title: '已恢复初始数据', icon: 'success' });
      },
    });
  },
});
