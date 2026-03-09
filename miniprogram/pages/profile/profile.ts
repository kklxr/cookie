/**
 * 个人中心页 - 三餐四季
 * 展示用户信息，支持修改头像、昵称，复制邀请码
 */

import { request, uploadImage } from '../../utils/request';

/** 默认头像占位（灰色圆形） */
const DEFAULT_AVATAR =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iI0RFRERFQiIvPjwvc3ZnPg==';

Page({
  /** 页面数据 */
  data: {
    /** 用户信息 */
    userInfo: {} as IUserInfo,
    /** 默认头像 */
    defaultAvatar: DEFAULT_AVATAR
  },

  /** 页面显示时获取最新用户信息 */
  onShow() {
    this.fetchUserInfo();
  },

  /**
   * 从接口获取用户信息
   */
  fetchUserInfo() {
    request<IUserInfo>({ url: '/api/user/info' })
      .then((res) => {
        this.setData({ userInfo: res.data });
        // 同步到全局
        getApp<IAppOption>().globalData.userInfo = res.data;
      })
      .catch(() => {});
  },

  /**
   * 修改头像
   * 使用 wx.chooseMedia 选图 + uploadImage 上传 + PUT /api/user/update
   */
  changeAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempPath = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中...' });
        uploadImage(tempPath)
          .then((url) => {
            return request({
              url: '/api/user/update',
              method: 'PUT',
              data: { avatarUrl: url }
            });
          })
          .then(() => {
            wx.hideLoading();
            wx.showToast({ title: '修改成功', icon: 'success' });
            this.fetchUserInfo();
          })
          .catch(() => {
            wx.hideLoading();
          });
      }
    });
  },

  /**
   * 修改昵称
   * 使用 wx.showModal 弹出输入框
   */
  changeNickname() {
    const { nickname } = this.data.userInfo;
    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: '请输入新昵称',
      content: nickname || '',
      success: (res) => {
        if (res.confirm && res.content) {
          const newNickname = (res.content as string).trim();
          if (!newNickname) return;
          request({
            url: '/api/user/update',
            method: 'PUT',
            data: { nickname: newNickname }
          })
            .then(() => {
              wx.showToast({ title: '修改成功', icon: 'success' });
              this.fetchUserInfo();
            });
        }
      }
    });
  },

  /**
   * 复制邀请码到剪贴板
   */
  copyInviteCode() {
    const { inviteCode } = this.data.userInfo;
    if (!inviteCode) {
      wx.showToast({ title: '暂无邀请码', icon: 'none' });
      return;
    }
    wx.setClipboardData({
      data: inviteCode,
      success: () => {
        wx.showToast({ title: '已复制邀请码', icon: 'success' });
      }
    });
  }
});
