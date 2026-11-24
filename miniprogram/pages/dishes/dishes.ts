/**
 * 菜品库页 - 三餐四季点菜小程序
 * 菜品管理：分类筛选、搜索、添加、编辑、删除
 *
 * 没有分页：本地数据一次性读出来即可，
 * 增删改后重新 listDishes() 刷新列表。
 */

import { listCategories, listDishes, addDish, updateDish, deleteDish } from '../../utils/storage';
import { saveLocalImage, removeLocalFile } from '../../utils/file';

/** 编辑中的菜品（含 picker 展示用字段） */
interface IEditingDish {
  id?: number;
  name: string;
  categoryId: number;
  imageUrl: string;
  tag: string;
  _categoryIndex: number;
  _categoryName: string;
}

Page({
  /** 本次新选、还没保存到菜品上的图片路径（取消时要删掉） */
  _newImagePath: '' as string,

  /** 搜索防抖定时器 */
  _searchTimer: null as ReturnType<typeof setTimeout> | null,

  data: {
    /** 分类列表 */
    categories: [] as ICategory[],
    /** 菜品列表 */
    dishes: [] as IDish[],
    /** 当前筛选分类 id，0 表示全部 */
    filterCategoryId: 0,
    /** 搜索关键词 */
    searchKeyword: '',
    /** 是否显示添加/编辑弹窗 */
    showEditModal: false,
    /** 弹窗模式：add 添加 / edit 编辑 */
    editMode: 'add' as 'add' | 'edit',
    /** 编辑中的菜品 */
    editingDish: {
      name: '',
      categoryId: 0,
      imageUrl: '',
      tag: '',
      _categoryIndex: 0,
      _categoryName: '',
    } as IEditingDish,
  },

  onShow() {
    this.loadCategories();
    this.loadDishes();
  },

  /** 读取分类（分类目前是示例数据，页面只做筛选，不提供增删） */
  loadCategories() {
    this.setData({ categories: listCategories() });
  },

  /** 按当前筛选条件读取菜品 */
  loadDishes() {
    this.setData({
      dishes: listDishes({
        categoryId: this.data.filterCategoryId,
        keyword: this.data.searchKeyword,
      }),
    });
  },

  /** 搜索输入，300ms 防抖 */
  onSearchInput(e: WechatMiniprogram.Input) {
    const value = (e.detail?.value ?? '').trim();
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this._searchTimer = null;
      this.setData({ searchKeyword: value });
      this.loadDishes();
    }, 300);
  },

  /** 切换分类筛选 */
  selectCategory(e: WechatMiniprogram.TouchEvent) {
    const id = (e.currentTarget.dataset.id as number) ?? 0;
    this.setData({ filterCategoryId: id });
    this.loadDishes();
  },

  /** 根据 categoryId 计算 picker 的索引和名称 */
  getCategoryIndexAndName(categoryId: number): { index: number; name: string } {
    const { categories } = this.data;
    const index = categories.findIndex((item) => item.id === categoryId);
    return {
      index: index >= 0 ? index : 0,
      name: categories[index]?.name ?? categories[0]?.name ?? '请选择分类',
    };
  },

  /** 打开添加菜品弹窗 */
  showAddModal() {
    const first = this.data.categories[0];
    if (!first) {
      wx.showToast({ title: '没有可用分类', icon: 'none' });
      return;
    }
    this._newImagePath = '';
    this.setData({
      showEditModal: true,
      editMode: 'add',
      editingDish: {
        name: '',
        categoryId: first.id,
        imageUrl: '',
        tag: '',
        _categoryIndex: 0,
        _categoryName: first.name,
      },
    });
  },

  /** 打开编辑菜品弹窗 */
  showEditModal(e: WechatMiniprogram.TouchEvent) {
    const dish = e.currentTarget.dataset.dish as IDish;
    if (!dish) return;

    this._newImagePath = '';
    const { index, name } = this.getCategoryIndexAndName(dish.categoryId);
    this.setData({
      showEditModal: true,
      editMode: 'edit',
      editingDish: {
        id: dish.id,
        name: dish.name,
        categoryId: dish.categoryId,
        imageUrl: dish.imageUrl || '',
        tag: dish.tag || '',
        _categoryIndex: index,
        _categoryName: name,
      },
    });
  },

  /** 关闭弹窗（取消时删掉本次新选但没保存的图片） */
  hideModal() {
    if (this._newImagePath) {
      removeLocalFile(this._newImagePath);
      this._newImagePath = '';
    }
    this.setData({ showEditModal: false });
  },

  /** 阻止点击弹窗内容时关闭 */
  preventClose() {},

  /** 菜品名称输入 */
  onNameInput(e: WechatMiniprogram.Input) {
    this.setData({ 'editingDish.name': e.detail?.value ?? '' });
  },

  /** 标签输入 */
  onTagInput(e: WechatMiniprogram.Input) {
    this.setData({ 'editingDish.tag': e.detail?.value ?? '' });
  },

  /** 分类选择（picker change） */
  onCategoryChange(e: WechatMiniprogram.PickerChange) {
    const index = Number(e.detail?.value ?? 0);
    const category = this.data.categories[index];
    if (!category) return;
    this.setData({
      'editingDish.categoryId': category.id,
      'editingDish._categoryIndex': index,
      'editingDish._categoryName': category.name,
    });
  },

  /** 选择图片来源：拍照 / 相册 */
  chooseImage() {
    wx.showActionSheet({
      itemList: ['拍照', '从相册选择'],
      success: (res) => {
        const sourceType = res.tapIndex === 0 ? 'camera' : 'album';
        this.pickAndSaveImage(sourceType as 'camera' | 'album');
      },
    });
  },

  /**
   * 选图并把临时文件复制到本地持久目录，路径直接显示在弹窗里
   * @param source 图片来源：camera 拍照 / album 相册
   */
  pickAndSaveImage(source: 'camera' | 'album') {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: [source],
      camera: 'back',
      success: (res) => {
        const tempPath = res.tempFiles[0]?.tempFilePath;
        if (!tempPath) return;
        const savedPath = saveLocalImage(tempPath, 'dish');
        // 连续换图时，删掉上一张还没保存进菜品的新图
        if (this._newImagePath && this._newImagePath !== savedPath) {
          removeLocalFile(this._newImagePath);
        }
        this._newImagePath = savedPath;
        this.setData({ 'editingDish.imageUrl': savedPath });
      },
      fail: (err) => {
        console.warn('[dishes] 选择图片失败', err);
      },
    });
  },

  /** 保存菜品（添加或编辑） */
  saveDish() {
    const { editingDish, editMode } = this.data;
    const name = editingDish.name.trim();

    if (!name) {
      wx.showToast({ title: '请输入菜品名称', icon: 'none' });
      return;
    }
    if (!editingDish.categoryId) {
      wx.showToast({ title: '请选择分类', icon: 'none' });
      return;
    }

    if (editMode === 'add') {
      addDish({
        name,
        categoryId: editingDish.categoryId,
        imageUrl: editingDish.imageUrl,
        tag: editingDish.tag,
      });
      wx.showToast({ title: '添加成功', icon: 'success' });
    } else if (editingDish.id) {
      updateDish(editingDish.id, {
        name,
        categoryId: editingDish.categoryId,
        imageUrl: editingDish.imageUrl,
        tag: editingDish.tag,
      });
      wx.showToast({ title: '保存成功', icon: 'success' });
    }

    // 图片已经写进菜品，弹窗关闭时不要再删
    this._newImagePath = '';
    this.hideModal();
    this.loadDishes();
  },

  /** 删除菜品 */
  deleteDish(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as number;
    if (!id) return;

    wx.showModal({
      title: '删除菜品',
      content: '确定要删除这道菜吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (!res.confirm) return;
        deleteDish(id);
        wx.showToast({ title: '删除成功', icon: 'success' });
        this.loadDishes();
      },
    });
  },
});
