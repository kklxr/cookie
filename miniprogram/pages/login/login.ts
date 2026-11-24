/**
 * 首次使用引导页 - 三餐四季
 *
 * 关于"微信登录"，当前微信的能力边界（重要）：
 *   1. wx.login() 只能拿到 code，必须由后端用 AppSecret 换 openid，本项目暂无后端；
 *   2. wx.getUserInfo / wx.getUserProfile 自 2022-10 起已收回真实昵称头像，
 *      只会返回"微信用户"和灰色默认头像；
 *   3. 现在唯一合规的做法是让用户主动授权：
 *        button open-type="chooseAvatar"  -> 选微信头像或相册图
 *        input type="nickname"            -> 唤起微信昵称填写
 *
 * 所以本页做的是「授权引导 + 本地保存」，不是静默登录。
 */

import { saveLocalImage } from '../../utils/file';
import { getUserInfo, updateUserInfo } from '../../utils/storage';
import { DEFAULT_AVATAR } from '../../utils/util';

Page({
  data: {
    /** 头像预览地址（选择后的临时/本地路径） */
    avatarUrl: '',
    /** 昵称 */
    nickname: '',
    /** 默认头像 */
    defaultAvatar: DEFAULT_AVATAR,
    /** 提交中，防止重复点击 */
    submitting: false,
  },

  /** chooseAvatar 返回的临时路径，提交时才转存到本地目录 */
  _tempAvatarPath: '',

  onLoad() {
    const user = getUserInfo();
    // 已经设置过头像或昵称，说明不是首次使用，直接进首页
    if (user.nickname || user.avatarUrl) {
      wx.switchTab({ url: '/pages/home/home' });
      return;
    }

    // 演示 wx.login 的用法：无后端时 code 无法兑换身份，只打印出来
    // 以后接了后端，把 code 发给 /api/auth/login 换 token 即可
    wx.login({
      success: (res) => {
        console.info('[login] 微信登录 code（需后端换取 openid）:', res.code);
      },
      fail: (err) => {
        console.warn('[login] wx.login 失败', err);
      },
    });
  },

  /** 选择头像：只做预览，提交时才落盘 */
  onChooseAvatar(e: WechatMiniprogram.CustomEvent) {
    const { avatarUrl } = e.detail as { avatarUrl: string };
    if (!avatarUrl) return;
    this._tempAvatarPath = avatarUrl;
    this.setData({ avatarUrl });
  },

  /**
   * 昵称输入 / 失焦 / 确认
   * type="nickname" 自动填充微信昵称时 bindinput 不触发，需要 bindblur / bindchange 兜底
   */
  onNicknameInput(e: WechatMiniprogram.CustomEvent) {
    const value = (e.detail as { value: string }).value;
    this.setData({ nickname: value ? value.trim() : '' });
  },

  /** 保存资料并进入首页 */
  submit() {
    if (this.data.submitting) return;

    const nickname = this.data.nickname.trim();
    const hasAvatar = !!(this._tempAvatarPath || this.data.avatarUrl);
    if (!hasAvatar && !nickname) {
      wx.showToast({ title: '请至少设置头像或昵称', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });

    const patch: Partial<IUserInfo> = {};
    if (nickname) patch.nickname = nickname;
    if (this._tempAvatarPath) {
      // 临时路径会在重启后失效，转存到小程序用户目录
      patch.avatarUrl = saveLocalImage(this._tempAvatarPath, 'avatar');
    }
    updateUserInfo(patch);
    getApp<IAppOption>().refreshUserInfo();

    wx.switchTab({ url: '/pages/home/home' });
  },
});
