/**
 * 菜品库页 - 三餐四季点菜小程序
 * 菜品管理：分类筛选、搜索、添加、编辑、删除
 */

import { request, uploadImage } from '../../utils/request';
import { getImageUrl } from '../../utils/util';

/** 菜品列表 API 响应 */
interface IDishesRes {
  total: number;
  list: IDish[];
}

/** 编辑中的菜品数据（含 picker 展示用字段） */
interface IEditingDish {
  id?: number;
  name: string;
  categoryId: number;
  imageUrl: string;
  tag: string;
  _categoryIndex?: number;
  _categoryName?: string;
}

Page({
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
    /** 编辑中的菜品数据 */
    editingDish: {} as IEditingDish,
    /** 当前页码 */
    page: 1,
    /** 每页条数 */
    pageSize: 10,
    /** 总记录数 */
    total: 0,
    /** 是否正在加载 */
    loading: false,
    /** 防抖定时器 */
    _searchTimer: null as number | null
  },

  onLoad() {},

  onShow() {
    this.setData({ page: 1 });
    this.loadCategories();
    this.loadDishes();
  },

  /**
   * 加载分类列表
   */
  async loadCategories() {
    try {
      const res = await request<ICategory[]>({
        url: '/api/categories',
        method: 'GET'
      });
      const list = res.data ?? [];
      this.setData({
        categories: Array.isArray(list) ? list : []
      });
    } catch (_) {
      this.setData({ categories: [] });
    }
  },

  /**
   * 加载菜品列表
   */
  async loadDishes() {
    const { filterCategoryId, searchKeyword, page, pageSize, loading } = this.data;
    if (loading) return;

    this.setData({ loading: true });

    try {
      const res = await request<IDishesRes>({
        url: '/api/dishes',
        method: 'GET',
        data: {
          categoryId: filterCategoryId || undefined,
          keyword: searchKeyword || undefined,
          page,
          pageSize
        }
      });

      const list = res.data?.list ?? [];
      const total = res.data?.total ?? 0;

      this.setData({
        dishes: list.map(d => ({ ...d, imageUrl: getImageUrl(d.imageUrl) })),
        total,
        page: page + 1,
        loading: false
      });
    } catch (_) {
      this.setData({ loading: false });
    }
  },

  /**
   * 搜索输入，300ms 防抖
   */
  onSearchInput(e: WechatMiniprogram.Input) {
    const value = (e.detail?.value ?? '').trim();

    if (this.data._searchTimer) {
      clearTimeout(this.data._searchTimer);
    }

    const timer = setTimeout(() => {
      this.setData(
        { searchKeyword: value, page: 1 },
        () => this.loadDishes()
      );
    }, 300) as unknown as number;

    this.setData({ _searchTimer: timer });
  },

  /**
   * 根据 categoryId 计算分类在列表中的索引和名称
   */
  _getCategoryIndexAndName(categoryId: number): { index: number; name: string } {
    const categories = this.data.categories;
    const idx = categories.findIndex((c) => c.id === categoryId);
    return {
      index: idx >= 0 ? idx : 0,
      name: categories[idx]?.name ?? categories[0]?.name ?? '请选择分类'
    };
  },

  /**
   * 切换分类筛选
   */
  selectCategory(e: WechatMiniprogram.TouchEvent) {
    const id = (e.currentTarget.dataset.id as number) ?? 0;
    this.setData(
      {
        filterCategoryId: id,
        page: 1
      },
      () => this.loadDishes()
    );
  },

  /**
   * 显示添加菜品弹窗
   */
  showAddModal() {
    // 清除上次的临时上传路径
    (this as any)._uploadedImagePath = '';
    if (this.data.categories.length === 0) {
      wx.showToast({ title: '请先添加分类', icon: 'none' });
      return;
    }
    const firstId = this.data.categories[0]?.id ?? 0;
    const { name } = this._getCategoryIndexAndName(firstId);
    this.setData({
      showEditModal: true,
      editMode: 'add',
      editingDish: {
        name: '',
        categoryId: firstId,
        imageUrl: '',
        tag: '',
        _categoryIndex: 0,
        _categoryName: name
      }
    });
  },

  /**
   * 显示编辑菜品弹窗
   */
  showEditModal(e: WechatMiniprogram.TouchEvent) {
    // 清除上次的临时上传路径
    (this as any)._uploadedImagePath = '';
    const dish = e.currentTarget.dataset.dish as IDish;
    if (!dish) return;

    const { index, name } = this._getCategoryIndexAndName(dish.categoryId);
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
        _categoryName: name
      }
    });
  },

  /**
   * 隐藏弹窗
   */
  hideModal() {
    this.setData({ showEditModal: false });
  },

  /**
   * 菜品名称输入
   */
  onNameInput(e: WechatMiniprogram.Input) {
    this.setData({
      'editingDish.name': e.detail?.value ?? ''
    });
  },

  /**
   * 标签输入
   */
  onTagInput(e: WechatMiniprogram.Input) {
    this.setData({
      'editingDish.tag': e.detail?.value ?? ''
    });
  },

  /**
   * 分类选择（picker change）
   */
  onCategoryChange(e: WechatMiniprogram.PickerChange) {
    const index = Number(e.detail?.value ?? 0);
    const categories = this.data.categories;
    const cat = categories[index];
    const categoryId = cat?.id ?? 0;
    const categoryName = cat?.name ?? '';
    this.setData({
      'editingDish.categoryId': categoryId,
      'editingDish._categoryIndex': index,
      'editingDish._categoryName': categoryName
    });
  },

  /**
   * 选择图片来源：弹出操作菜单，支持拍照和从相册选择
   */
  chooseImage() {
    wx.showActionSheet({
      itemList: ['拍照', '从相册选择'],
      success: (res) => {
        // tapIndex 0=拍照, 1=相册
        const sourceType = res.tapIndex === 0 ? 'camera' : 'album';
        this._pickAndUploadImage(sourceType as 'camera' | 'album');
      }
    });
  },

  /**
   * 执行选图并上传
   * @param source 图片来源：camera 拍照 / album 相册
   */
  async _pickAndUploadImage(source: 'camera' | 'album') {
    try {
      const res = await wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: [source],
        // 拍照时使用后置摄像头
        camera: 'back'
      });
      const tempPath = res.tempFiles[0]?.tempFilePath;
      if (!tempPath) return;

      wx.showLoading({ title: '上传中...' });
      const url = await uploadImage(tempPath);
      wx.hideLoading();

      // 拼接完整 URL 用于预览
      const fullUrl = getImageUrl(url);
      this.setData({ 'editingDish.imageUrl': fullUrl });
      // 记录相对路径用于保存到后端
      (this as any)._uploadedImagePath = url;
    } catch (_) {
      wx.hideLoading();
    }
  },

  /**
   * 保存菜品（添加或编辑）
   */
  async saveDish() {
    const { editingDish, editMode } = this.data;
    const { name, categoryId } = editingDish;

    if (!name?.trim()) {
      wx.showToast({ title: '请输入菜品名称', icon: 'none' });
      return;
    }

    if (!categoryId) {
      wx.showToast({ title: '请选择分类', icon: 'none' });
      return;
    }

    // 优先使用上传后的相对路径（服务器存储路径），若无新上传则使用原有 imageUrl
    const savedImageUrl = (this as any)._uploadedImagePath || editingDish.imageUrl || '';

    try {
      if (editMode === 'add') {
        await request({
          url: '/api/dishes',
          method: 'POST',
          data: {
            name: name.trim(),
            categoryId,
            imageUrl: savedImageUrl || undefined,
            tag: editingDish.tag?.trim() || undefined
          }
        });
        wx.showToast({ title: '添加成功', icon: 'success' });
      } else {
        await request({
          url: `/api/dishes/${editingDish.id}`,
          method: 'PUT',
          data: {
            name: name.trim(),
            categoryId,
            imageUrl: savedImageUrl || undefined,
            tag: editingDish.tag?.trim() || undefined
          }
        });
        wx.showToast({ title: '保存成功', icon: 'success' });
      }

      // 清除临时上传路径
      (this as any)._uploadedImagePath = '';
      this.hideModal();
      this.setData({ page: 1 });
      this.loadDishes();
    } catch (_) {
      // 错误已在 request 中 toast
    }
  },

  /**
   * 删除菜品
   */
  deleteDish(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as number;
    if (!id) return;

    wx.showModal({
      title: '删除菜品',
      content: '确定要删除这道菜吗？',
      success: async (res) => {
        if (!res.confirm) return;

        try {
          await request({
            url: `/api/dishes/${id}`,
            method: 'DELETE'
          });
          wx.showToast({ title: '删除成功', icon: 'success' });
          this.setData({ page: 1 });
          this.loadDishes();
        } catch (_) {}
      }
    });
  }
});
