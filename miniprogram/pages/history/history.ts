/**
 * 历史页 - 三餐四季点菜小程序
 * 展示点菜历史记录，支持分页加载、下拉刷新、长按删除
 */

import { request } from '../../utils/request';
import { getImageUrl } from '../../utils/util';

/** 历史记录 API 响应 */
interface IHistoryRes {
  total: number;
  list: IOrder[];
}

Page({
  data: {
    /** 历史记录列表 */
    list: [] as IOrder[],
    /** 当前页码 */
    page: 1,
    /** 每页条数 */
    pageSize: 10,
    /** 总记录数 */
    total: 0,
    /** 是否正在加载 */
    loading: false,
    /** 是否已加载完 */
    noMore: false,
    /** 副标题显示的伙伴昵称（从关系信息获取，默认"廖新茹"） */
    partnerName: '廖新茹'
  },

  onLoad() {
    // 可从 storage 或接口获取伙伴昵称，此处使用默认值
  },

  onShow() {
    // 每次显示时重置列表并加载第一页
    this.setData({
      list: [],
      page: 1,
      total: 0,
      noMore: false
    });
    this.loadData();
  },

  /**
   * 加载历史记录数据
   */
  async loadData() {
    const { page, pageSize, list, loading, noMore } = this.data;
    if (loading || noMore) return;

    this.setData({ loading: true });

    try {
      const res = await request<IHistoryRes>({
        url: '/api/orders/history',
        method: 'GET',
        data: { page, pageSize }
      });

      const rawList = res.data?.list ?? [];
      const total = res.data?.total ?? 0;
      // 处理图片 URL 和日期格式
      const newList = rawList.map((o) => ({
        ...o,
        dishes: (o.dishes || []).map((d: any) => ({ ...d, imageUrl: getImageUrl(d.imageUrl) })),
        _dateText: this.formatDate(o.createdAt),
        _timeText: this.formatTime(o.createdAt)
      }));
      const mergedList = page === 1 ? newList : [...list, ...newList];
      const nextNoMore = mergedList.length >= total;

      this.setData({
        list: mergedList,
        total,
        page: page + 1,
        noMore: nextNoMore,
        loading: false
      });
    } catch (_) {
      this.setData({ loading: false });
    }
  },

  /**
   * 滚动到底部，加载更多
   */
  onScrollToLower() {
    this.loadData();
  },

  /**
   * 长按卡片，弹出操作菜单（删除）
   * @param e 事件对象，e.currentTarget.dataset.id 为订单 id
   */
  deleteOrder(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as number;
    if (!id) return;

    wx.showActionSheet({
      itemList: ['删除'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this._confirmDeleteOrder(id);
        }
      }
    });
  },

  /**
   * 确认删除订单
   */
  _confirmDeleteOrder(id: number) {
    wx.showModal({
      title: '删除记录',
      content: '确定要删除这条点菜记录吗？',
      success: async (res) => {
        if (!res.confirm) return;

        try {
          await request({
            url: `/api/orders/${id}`,
            method: 'DELETE'
          });
          wx.showToast({ title: '删除成功', icon: 'success' });

          const { list } = this.data;
          this.setData({
            list: list.filter((item) => item.id !== id),
            total: this.data.total - 1
          });
        } catch (_) {}
      }
    });
  },

  /**
   * 智能日期格式化：今天/昨天/前天/具体日期
   * @param dateStr ISO 日期字符串
   * @returns 格式化后的日期文案
   */
  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const today = new Date();
    const diff = Math.floor((today.getTime() - d.getTime()) / (24 * 60 * 60 * 1000));

    if (diff === 0) return '今天';
    if (diff === 1) return '昨天';
    if (diff === 2) return '前天';

    const m = d.getMonth() + 1;
    const day = d.getDate();
    return `${m}月${day}日`;
  },

  /**
   * 提取时间 HH:mm
   * @param dateStr ISO 日期字符串
   * @returns 时间字符串
   */
  formatTime(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const h = d.getHours();
    const m = d.getMinutes();
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({
      list: [],
      page: 1,
      total: 0,
      noMore: false
    });
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    });
  }
});
