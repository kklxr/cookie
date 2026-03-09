/**
 * 点菜页 - 三餐四季
 * 功能：分类浏览、搜索、选菜、数量调节、提交订单
 */
import { request } from '../../utils/request';
import { getImageUrl } from '../../utils/util';

/** 分类 emoji 映射（后端可能不返回，前端兜底） */
const CATEGORY_ICONS: Record<string, string> = {
  荤菜: '🥩',
  素菜: '🥬',
  汤类: '🍲',
  主食: '🍚',
  面食: '🍜',
  凉菜: '🥗',
};

/** 默认分类图标 */
const DEFAULT_CATEGORY_ICON = '🍽️';

Page({
  /** 防抖定时器 */
  _searchTimer: null as ReturnType<typeof setTimeout> | null,

  data: {
    /** 分类列表（从 groupedDishes 提取） */
    categories: [] as IDishGrouped[],
    /** 分组菜品（原始数据） */
    groupedDishes: [] as IDishGrouped[],
    /** 搜索过滤后的分组菜品 */
    filteredDishes: [] as IDishGrouped[],
    /** 当前选中的分类 ID */
    selectedCategory: 0 as number,
    /** 已选菜品 Map：{ dishId: { dish, quantity } }，WXML 中通过 selectedDishes[dish.id] 访问 */
    selectedDishes: {} as Record<number, { dish: IDish; quantity: number }>,
    /** 搜索关键词 */
    searchKeyword: '',
    /** 是否显示确认弹窗 */
    showConfirmModal: false,
    /** 留言内容 */
    comment: '',
    /** 餐次：breakfast | lunch | dinner | other */
    mealType: 'lunch' as string,
    /** 已选总道数（用于底部栏展示） */
    totalCount: 0,
    /** 右侧 scroll-into-view 目标 id，用于点击分类时滚动 */
    scrollIntoView: '',
    /** 确认弹窗中展示的菜品列表（从 selectedDishes 转换） */
    confirmDishList: [] as { id: number; name: string; quantity: number }[],
  },

  /**
   * 页面显示时拉取菜品数据
   */
  onShow() {
    this.loadDishes();
  },

  /**
   * 加载分组菜品数据
   */
  async loadDishes() {
    try {
      const res = await request<IDishGrouped[]>({
        url: '/api/dishes/grouped',
        method: 'GET',
      });
      const grouped = res.data || [];
      // 补充分类图标 + 处理菜品图片 URL
      const withIcons = grouped.map((g) => ({
        ...g,
        categoryIcon: g.categoryIcon || CATEGORY_ICONS[g.categoryName] || DEFAULT_CATEGORY_ICON,
        dishes: g.dishes.map(d => ({ ...d, imageUrl: getImageUrl(d.imageUrl) })),
      }));
      const categories = withIcons;
      const selectedCategory = categories[0]?.categoryId ?? 0;
      this.setData({
        groupedDishes: withIcons,
        categories,
        selectedCategory,
      });
      this.filterDishes(this.data.searchKeyword, withIcons);
    } catch (err) {
      console.error('加载菜品失败', err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  /**
   * 搜索输入，300ms 防抖，前端本地过滤
   */
  onSearchInput(e: WechatMiniprogram.CustomEvent) {
    const keyword = (e.detail?.value ?? '').trim();
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this._searchTimer = null;
      this.filterDishes(keyword);
    }, 300);
    this.setData({ searchKeyword: keyword });
  },

  /**
   * 根据关键词过滤菜品，并合并选中状态（selectedQuantity）供 WXML 使用
   * @param keyword 搜索关键词
   * @param grouped 可选，传入时使用此数据而非 data.groupedDishes（用于 loadDishes 时序）
   */
  filterDishes(keyword: string, grouped?: IDishGrouped[]) {
    const { groupedDishes, selectedDishes } = this.data;
    let base = grouped ?? groupedDishes;
    if (keyword) {
      const lower = keyword.toLowerCase();
      base = base
        .map((g) => ({
          ...g,
          dishes: g.dishes.filter(
            (d) =>
              d.name.toLowerCase().includes(lower) ||
              (d.tag && d.tag.toLowerCase().includes(lower))
          ),
        }))
        .filter((g) => g.dishes.length > 0);
    }
    const merged = this.mergeSelectionIntoDishes(base, selectedDishes);
    this.setData({ filteredDishes: merged });
  },

  /**
   * 将 selectedDishes 的 quantity 合并到每个 dish，得到 selectedQuantity 字段
   */
  mergeSelectionIntoDishes(
    groups: IDishGrouped[],
    selected: Record<number, { dish: IDish; quantity: number }>
  ): IDishGrouped[] {
    return groups.map((g) => ({
      ...g,
      dishes: g.dishes.map((d) => ({
        ...d,
        selectedQuantity: selected[d.id]?.quantity ?? 0,
      })),
    }));
  },

  /**
   * 点击左侧分类，右侧滚动到对应分组
   */
  selectCategory(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget?.dataset?.id as number;
    if (id == null) return;
    this.setData({
      selectedCategory: id,
      scrollIntoView: `group-${id}`,
    });
    // 清空 scrollIntoView 以便下次点击同一分类仍能滚动
    setTimeout(() => {
      this.setData({ scrollIntoView: '' });
    }, 300);
  },

  /**
   * 右侧菜品列表滚动时，可同步左侧选中（可选增强）
   */
  onDishScroll(_e: WechatMiniprogram.CustomEvent) {
    // 可选：根据滚动位置更新 selectedCategory
  },

  /**
   * 选中/取消菜品
   */
  toggleDish(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget?.dataset?.id as number;
    if (id == null) return;
    const { selectedDishes, filteredDishes } = this.data;
    const dish = this.findDishById(id, filteredDishes);
    if (!dish) return;

    const next = { ...selectedDishes };
    if (next[id]) {
      delete next[id];
    } else {
      next[id] = { dish, quantity: 1 };
    }
    this.setData({
      selectedDishes: next,
      totalCount: this.calcTotalCount(next),
    });
    this.filterDishes(this.data.searchKeyword);
  },

  /**
   * 增加数量
   */
  addQuantity(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget?.dataset?.id as number;
    if (id == null) return;
    const { selectedDishes, filteredDishes } = this.data;
    const dish = this.findDishById(id, filteredDishes);
    if (!dish || !selectedDishes[id]) return;

    const next = { ...selectedDishes };
    next[id] = { ...next[id], quantity: next[id].quantity + 1 };
    this.setData({
      selectedDishes: next,
      totalCount: this.calcTotalCount(next),
    });
    this.filterDishes(this.data.searchKeyword);
  },

  /**
   * 减少数量，减到 0 时取消选中
   */
  reduceQuantity(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget?.dataset?.id as number;
    if (id == null) return;
    const { selectedDishes, filteredDishes } = this.data;
    const dish = this.findDishById(id, filteredDishes);
    if (!dish || !selectedDishes[id]) return;

    const next = { ...selectedDishes };
    const qty = next[id].quantity - 1;
    if (qty <= 0) {
      delete next[id];
    } else {
      next[id] = { ...next[id], quantity: qty };
    }
    this.setData({
      selectedDishes: next,
      totalCount: this.calcTotalCount(next),
    });
    this.filterDishes(this.data.searchKeyword);
  },

  /**
   * 根据 id 在分组数据中查找菜品
   */
  findDishById(id: number, groups: IDishGrouped[]): IDish | null {
    for (const g of groups) {
      const d = g.dishes.find((x) => x.id === id);
      if (d) return d;
    }
    return null;
  },

  /**
   * 计算已选总道数
   */
  calcTotalCount(selected: Record<number, { dish: IDish; quantity: number }>): number {
    return Object.values(selected).reduce((sum, v) => sum + v.quantity, 0);
  },

  /**
   * 显示确认弹窗
   */
  showConfirm() {
    const { selectedDishes, totalCount } = this.data;
    if (totalCount <= 0) return;

    const confirmDishList = Object.values(selectedDishes).map((v) => ({
      id: v.dish.id,
      name: v.dish.name,
      quantity: v.quantity,
    }));
    this.setData({
      showConfirmModal: true,
      confirmDishList,
    });
  },

  /**
   * 阻止点击弹窗内容时关闭（事件不冒泡到 mask）
   */
  preventClose() {},

  /**
   * 隐藏确认弹窗
   */
  hideConfirm() {
    this.setData({ showConfirmModal: false });
  },

  /**
   * 留言输入
   */
  onCommentInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ comment: e.detail?.value ?? '' });
  },

  /**
   * 选择餐次
   */
  selectMealType(e: WechatMiniprogram.CustomEvent) {
    const type = e.currentTarget?.dataset?.type as string;
    if (type) this.setData({ mealType: type });
  },

  /**
   * 提交订单
   */
  async submitOrder() {
    const { selectedDishes, comment, mealType } = this.data;
    const dishes = Object.values(selectedDishes).map((v) => ({
      dishId: v.dish.id,
      quantity: v.quantity,
    }));
    if (dishes.length === 0) {
      wx.showToast({ title: '请先选择菜品', icon: 'none' });
      return;
    }

    try {
      await request({
        url: '/api/orders',
        method: 'POST',
        data: {
          dishes,
          comment: comment || undefined,
          mealType: mealType || undefined,
        },
      });
      wx.showToast({ title: '点菜成功', icon: 'success' });
      this.setData({
        showConfirmModal: false,
        selectedDishes: {},
        totalCount: 0,
        comment: '',
        mealType: 'lunch',
      });
      // 刷新菜品数据（更新 orderCount）
      this.loadDishes();
    } catch (err) {
      console.error('提交订单失败', err);
    }
  },
});
