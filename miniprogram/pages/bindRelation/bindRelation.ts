/**
 * 绑定关系页 - 三餐四季
 * 未绑定：展示我的邀请码，输入对方邀请码进行绑定
 * 已绑定：展示伴侣信息，支持解除绑定
 */

import { request } from '../../utils/request';

/** 关系信息 API 响应 */
interface IRelationshipRes {
  partner: { id: number; nickname: string; avatarUrl: string };
  bindDate: string;
  days: number;
}

/** 默认头像占位 */
const DEFAULT_AVATAR =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iI0RFRERFQiIvPjwvc3ZnPg==';

Page({
  /** 页面数据 */
  data: {
    /** 是否已绑定关系 */
    hasRelationship: false,
    /** 关系信息（已绑定时） */
    relationship: {
      partner: { id: 0, nickname: '', avatarUrl: '' },
      bindDate: '',
      days: 0
    } as IRelationshipRes,
    /** 我的邀请码 */
    myInviteCode: '' as string,
    /** 输入的对方邀请码 */
    partnerCode: '' as string,
    /** 当前用户信息 */
    userInfo: {} as IUserInfo,
    /** 默认头像 */
    defaultAvatar: DEFAULT_AVATAR
  },

  /** 页面显示时获取用户信息和关系信息 */
  onShow() {
    this.fetchUserInfo();
    this.fetchRelationship();
  },

  /**
   * 获取用户信息
   */
  fetchUserInfo() {
    request<IUserInfo>({ url: '/api/user/info' })
      .then((res) => {
        this.setData({
          userInfo: res.data,
          myInviteCode: res.data.inviteCode || ''
        });
      })
      .catch(() => {});
  },

  /**
   * 获取关系信息
   */
  fetchRelationship() {
    request<IRelationshipRes>({ url: '/api/relationship/info' })
      .then((res) => {
        this.setData({
          hasRelationship: true,
          relationship: res.data
        });
      })
      .catch(() => {
        this.setData({ hasRelationship: false });
      });
  },

  /**
   * 复制我的邀请码
   */
  copyInviteCode() {
    const { myInviteCode } = this.data;
    if (!myInviteCode) {
      wx.showToast({ title: '暂无邀请码', icon: 'none' });
      return;
    }
    wx.setClipboardData({
      data: myInviteCode,
      success: () => {
        wx.showToast({ title: '已复制邀请码', icon: 'success' });
      }
    });
  },

  /**
   * 输入对方邀请码
   */
  onCodeInput(e: WechatMiniprogram.CustomEvent) {
    const partnerCode = (e.detail as { value: string }).value?.trim() || '';
    this.setData({ partnerCode });
  },

  /**
   * 确认绑定
   */
  bindRelation() {
    const { partnerCode } = this.data;
    if (!partnerCode) {
      wx.showToast({ title: '请输入对方邀请码', icon: 'none' });
      return;
    }

    request({
      url: '/api/relationship/bind',
      method: 'POST',
      data: { inviteCode: partnerCode }
    })
      .then(() => {
        wx.showToast({ title: '绑定成功', icon: 'success' });
        this.fetchRelationship();
        getApp<IAppOption>().getUserInfo();
      });
  },

  /**
   * 解除绑定
   * 二次确认后调用 DELETE /api/relationship/unbind
   */
  unbindRelation() {
    wx.showModal({
      title: '解除绑定',
      content: '确定要解除绑定吗？解除后需要重新绑定才能恢复关系。',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (res.confirm) {
          request({
            url: '/api/relationship/unbind',
            method: 'DELETE'
          })
            .then(() => {
              wx.showToast({ title: '已解除绑定', icon: 'success' });
              this.setData({
                hasRelationship: false,
                relationship: {
                  partner: { id: 0, nickname: '', avatarUrl: '' },
                  bindDate: '',
                  days: 0
                }
              });
              getApp<IAppOption>().getUserInfo();
            });
        }
      }
    });
  }
});
