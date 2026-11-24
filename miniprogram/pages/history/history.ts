/**
 * 历史页 - 三餐四季点菜小程序
 * 展示点菜历史记录（本地数据，一次读全），支持下拉刷新、长按删除
 */

import { listOrders, deleteOrder as removeOrder } from '../../utils/storage';
import { formatDateText, formatTimeText, getMealText } from '../../utils/util';

Page({
  data: {
    /** 历史记录列表 */
    list: [] as IOrder[],
    /** 总记录数 */
    total: 0,
  },

  onShow() {
    this.loadData();
  },

  /** 读取全部点菜记录，并补上展示用的日期/时间/餐次文案 */
  loadData() {
    const list = listOrders().map((order) => ({
      ...order,
      _dateText: formatDateText(order.createdAt),
      _timeText: formatTimeText(order.createdAt),
      _mealText: getMealText(order.mealType),
    }));
    this.setData({ list, total: list.length });
  },

  /** 下拉刷新 */
  onPullDownRefresh() {
    this.loadData();
    wx.stopPullDownRefresh();
  },

  /**
   * 长按记录，弹出「删除」操作菜单
   * @param e 事件对象，dataset.id 为记录 id
   */
  onLongPress(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as number;
    if (!id) return;

    wx.showActionSheet({
      itemList: ['删除'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.confirmDelete(id);
        }
      },
    });
  },

  /** 二次确认后删除 */
  confirmDelete(id: number) {
    wx.showModal({
      title: '删除记录',
      content: '确定要删除这条点菜记录吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (!res.confirm) return;
        removeOrder(id);
        wx.showToast({ title: '删除成功', icon: 'success' });
        this.loadData();
      },
    });
  },
});
