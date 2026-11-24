/**
 * 点菜页 - 三餐四季
 * 功能：分类浏览、搜索、选菜、数量调节、提交点菜
 *
 * 数据来自本地数据层：
 *   groupDishes() -> 分类 + 菜品
 *   addOrder()    -> 写入一条点菜记录并累加被点次数
 */

import { groupDishes, addOrder } from '../../utils/storage';

/** 分类图标的兜底值（分类数据里没配 icon 时用） */
const DEFAULT_CATEGORY_ICON = '🍽️';

Page({
  /** 搜索防抖定时器 */
  _searchTimer: null as ReturnType<typeof setTimeout> | null,

  data: {
    /** 分类 + 分组菜品（左侧分类栏、右侧菜品列表共用） */
    groupedDishes: [] as IDishGrouped[],
    /** 搜索过滤后的分组菜品 */
    filteredDishes: [] as IDishGrouped[],
    /** 当前选中的分类 id（左侧高亮） */
    selectedCategory: 0 as number,
    /** 已选菜品：{ dishId: { dish, quantity } } */
    selectedDishes: {} as Record<number, { dish: IDish; quantity: number }>,
    /** 搜索关键词 */
    searchKeyword: '',
    /** 是否显示确认弹窗 */
    showConfirmModal: false,
    /** 留言内容 */
    comment: '',
    /** 餐次：breakfast | lunch | dinner | other */
    mealType: 'lunch' as string,
    /** 已选总份数 */
    totalCount: 0,
    /** 右侧 scroll-into-view 目标 id */
    scrollIntoView: '',
    /** 确认弹窗中展示的菜品列表 */
    confirmDishList: [] as Array<{ id: number; name: string; quantity: number }>,
  },

  onShow() {
    this.loadDishes();
  },

  /** 从本地读取分类和菜品 */
  loadDishes() {
    const grouped = groupDishes().map((group) => ({
      ...group,
      categoryIcon: group.categoryIcon || DEFAULT_CATEGORY_ICON,
    }));

    // 已选的菜如果被删掉了，这里顺手清理掉
    const selected: Record<number, { dish: IDish; quantity: number }> = {};
    Object.keys(this.data.selectedDishes).forEach((key) => {
      const id = Number(key);
      const hit = this.findDishById(id, grouped);
      if (hit) selected[id] = { dish: hit, quantity: this.data.selectedDishes[id].quantity };
    });

    this.setData({
      groupedDishes: grouped,
      selectedCategory: this.data.selectedCategory || grouped[0]?.categoryId || 0,
      selectedDishes: selected,
      totalCount: this.calcTotalCount(selected),
    });
    this.filterDishes(this.data.searchKeyword);
  },

  /**
   * 搜索输入，300ms 防抖后本地过滤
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
   * 按关键词过滤菜品，并把已选数量合并到菜品上（WXML 用 selectedQuantity 判断选中态）
   * @param keyword 搜索关键词
   */
  filterDishes(keyword: string) {
    let base = this.data.groupedDishes;
    if (keyword) {
      const lower = keyword.toLowerCase();
      base = base
        .map((group) => ({
          ...group,
          dishes: group.dishes.filter(
            (dish) =>
              dish.name.toLowerCase().indexOf(lower) >= 0 ||
              (dish.tag && dish.tag.toLowerCase().indexOf(lower) >= 0)
          ),
        }))
        .filter((group) => group.dishes.length > 0);
    }
    this.setData({ filteredDishes: this.mergeSelectionIntoDishes(base, this.data.selectedDishes) });
  },

  /** 把已选数量写进菜品对象，得到 selectedQuantity 字段 */
  mergeSelectionIntoDishes(
    groups: IDishGrouped[],
    selected: Record<number, { dish: IDish; quantity: number }>
  ): IDishGrouped[] {
    return groups.map((group) => ({
      ...group,
      dishes: group.dishes.map((dish) => ({
        ...dish,
        selectedQuantity: selected[dish.id]?.quantity ?? 0,
      })),
    }));
  },

  /** 点击左侧分类，右侧滚动到对应分组 */
  selectCategory(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget?.dataset?.id as number;
    if (id === null || id === undefined) return;
    this.setData({
      selectedCategory: id,
      scrollIntoView: `group-${id}`,
    });
    // 清空 scrollIntoView，保证再次点击同一分类还能滚动
    setTimeout(() => {
      this.setData({ scrollIntoView: '' });
    }, 300);
  },

  /** 选中 / 取消菜品 */
  toggleDish(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget?.dataset?.id as number;
    if (id === null || id === undefined) return;
    const dish = this.findDishById(id, this.data.groupedDishes);
    if (!dish) return;

    const selected = { ...this.data.selectedDishes };
    if (selected[id]) {
      delete selected[id];
    } else {
      selected[id] = { dish, quantity: 1 };
    }
    this.updateSelection(selected);
  },

  /** 数量 +1 */
  addQuantity(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget?.dataset?.id as number;
    if (id === null || id === undefined) return;
    const selected = { ...this.data.selectedDishes };
    if (!selected[id]) return;
    selected[id] = { ...selected[id], quantity: selected[id].quantity + 1 };
    this.updateSelection(selected);
  },

  /** 数量 -1，减到 0 时取消选中 */
  reduceQuantity(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget?.dataset?.id as number;
    if (id === null || id === undefined) return;
    const selected = { ...this.data.selectedDishes };
    if (!selected[id]) return;
    const quantity = selected[id].quantity - 1;
    if (quantity <= 0) {
      delete selected[id];
    } else {
      selected[id] = { ...selected[id], quantity };
    }
    this.updateSelection(selected);
  },

  /** 统一更新选中状态（同时刷新右侧列表的选中态） */
  updateSelection(selected: Record<number, { dish: IDish; quantity: number }>) {
    this.setData({
      selectedDishes: selected,
      totalCount: this.calcTotalCount(selected),
    });
    this.filterDishes(this.data.searchKeyword);
  },

  /** 在分组数据中按 id 查找菜品 */
  findDishById(id: number, groups: IDishGrouped[]): IDish | null {
    for (const group of groups) {
      const dish = group.dishes.find((item) => item.id === id);
      if (dish) return dish;
    }
    return null;
  },

  /** 已选总份数 */
  calcTotalCount(selected: Record<number, { dish: IDish; quantity: number }>): number {
    return Object.keys(selected).reduce((sum, key) => sum + selected[Number(key)].quantity, 0);
  },

  /** 显示确认弹窗 */
  showConfirm() {
    const { selectedDishes, totalCount } = this.data;
    if (totalCount <= 0) return;

    const confirmDishList = Object.keys(selectedDishes).map((key) => {
      const item = selectedDishes[Number(key)];
      return { id: item.dish.id, name: item.dish.name, quantity: item.quantity };
    });
    this.setData({ showConfirmModal: true, confirmDishList });
  },

  /** 阻止点击弹窗内容时关闭（事件不冒泡到遮罩） */
  preventClose() {},

  /** 隐藏确认弹窗 */
  hideConfirm() {
    this.setData({ showConfirmModal: false });
  },

  /** 留言输入 */
  onCommentInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ comment: e.detail?.value ?? '' });
  },

  /** 选择餐次 */
  selectMealType(e: WechatMiniprogram.CustomEvent) {
    const type = e.currentTarget?.dataset?.type as string;
    if (type) this.setData({ mealType: type });
  },

  /** 提交点菜，写入本地存储 */
  submitOrder() {
    const { selectedDishes, comment, mealType } = this.data;
    const dishes = Object.keys(selectedDishes).map((key) => {
      const item = selectedDishes[Number(key)];
      return { dishId: item.dish.id, quantity: item.quantity };
    });

    if (dishes.length === 0) {
      wx.showToast({ title: '请先选择菜品', icon: 'none' });
      return;
    }

    const order = addOrder({ dishes, comment, mealType });
    if (!order) {
      wx.showToast({ title: '点菜失败，菜品可能已被删除', icon: 'none' });
      return;
    }

    wx.showToast({ title: '点菜成功', icon: 'success' });
    this.setData({
      showConfirmModal: false,
      selectedDishes: {},
      totalCount: 0,
      comment: '',
      mealType: 'lunch',
    });
    // 重新读取菜品，刷新「已点 N 次」
    this.loadDishes();
  },
});
