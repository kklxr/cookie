/**
 * 登录引导页 - 三餐四季
 * 首次登录时引导用户设置头像和昵称
 * 使用 chooseAvatar + type="nickname" 替代已废弃的 getUserProfile
 */

import { request, uploadImage } from '../../utils/request';

Page({
  /** 页面数据 */
  data: {
    /** 头像 URL，上传成功后保存 */
    avatarUrl: '' as string,
    /** 用户输入的昵称 */
    nickname: '' as string,
    /** 提交中状态，防止重复提交 */
    loading: false
  },

  /** 页面加载 */
  onLoad() {
    // 先调用 app.login() 进行微信登录获取 token
    const app = getApp<IAppOption>();
    app.login().catch(() => {
      wx.showToast({ title: '登录失败', icon: 'none' });
    });
  },

  /**
   * 选择头像回调
   * 微信 chooseAvatar 会返回临时路径，需上传到服务器
   */
  onChooseAvatar(e: WechatMiniprogram.CustomEvent) {
    const { avatarUrl } = e.detail as { avatarUrl: string };
    if (!avatarUrl) return;

    this.setData({ loading: true });
    uploadImage(avatarUrl)
      .then((url) => {
        this.setData({ avatarUrl: url, loading: false });
      })
      .catch(() => {
        this.setData({ loading: false });
      });
  },

  /**
   * 昵称输入
   */
  onNicknameInput(e: WechatMiniprogram.CustomEvent) {
    const nickname = (e.detail as { value: string }).value?.trim() || '';
    this.setData({ nickname });
  },

  /**
   * 提交设置
   * 头像和昵称至少填一个才能提交
   */
  submit() {
    const { avatarUrl, nickname, loading } = this.data;
    if (loading) return;

    // 至少填一个
    if (!avatarUrl && !nickname) {
      wx.showToast({ title: '请至少设置头像或昵称', icon: 'none' });
      return;
    }

    this.setData({ loading: true });
    const data: { nickname?: string; avatarUrl?: string } = {};
    if (nickname) data.nickname = nickname;
    if (avatarUrl) data.avatarUrl = avatarUrl;

    request({
      url: '/api/user/update',
      method: 'PUT',
      data
    })
      .then(() => {
        // 更新全局 userInfo
        const app = getApp<IAppOption>();
        app.getUserInfo();
        wx.switchTab({ url: '/pages/home/home' });
      })
      .catch(() => {
        this.setData({ loading: false });
      });
  }
});
