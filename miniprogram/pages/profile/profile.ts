/**
 * 个人中心页 - 三餐四季
 *
 * 没有后端账号，用户资料（昵称、头像）直接存在本地：
 *   getUserInfo() / updateUserInfo()  ->  本地 Storage
 *   头像图片通过 saveLocalImage() 复制到本地用户目录
 */

import { getUserInfo, updateUserInfo, getStats, resetAllData } from '../../utils/storage';
import { saveLocalImage, removeLocalFile } from '../../utils/file';
import { DEFAULT_AVATAR, daysSince } from '../../utils/util';

Page({
  data: {
    /** 用户资料 */
    userInfo: {} as IUserInfo,
    /** 默认头像 */
    defaultAvatar: DEFAULT_AVATAR,
    /** 统计数据 */
    stats: {
      monthOrderCount: 0,
      totalOrderCount: 0,
      totalDishCount: 0,
      topDishes: [],
    } as IStats,
    /** 从首次使用到今天的天数 */
    usedDays: 1,
  },

  onShow() {
    this.loadData();
  },

  /** 读取本地用户资料和统计 */
  loadData() {
    const userInfo = getUserInfo();
    this.setData({
      userInfo,
      stats: getStats(),
      usedDays: daysSince(userInfo.createdAt),
    });
  },

  /** 修改头像：选图 -> 复制到本地目录 -> 更新资料 */
  changeAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempPath = res.tempFiles[0]?.tempFilePath;
        if (!tempPath) return;

        const oldAvatar = this.data.userInfo.avatarUrl;
        const userInfo = updateUserInfo({ avatarUrl: saveLocalImage(tempPath, 'avatar') });
        if (oldAvatar && oldAvatar !== userInfo.avatarUrl) removeLocalFile(oldAvatar);

        getApp<IAppOption>().refreshUserInfo();
        this.setData({ userInfo });
        wx.showToast({ title: '修改成功', icon: 'success' });
      },
      fail: (err) => {
        console.warn('[profile] 选择头像失败', err);
      },
    });
  },

  /** 修改昵称（wx.showModal 的可编辑模式） */
  changeNickname() {
    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: '请输入新昵称',
      content: this.data.userInfo.nickname || '',
      success: (res) => {
        if (!res.confirm) return;
        const nickname = (res.content || '').trim();
        if (!nickname) {
          wx.showToast({ title: '昵称不能为空', icon: 'none' });
          return;
        }
        const userInfo = updateUserInfo({ nickname });
        getApp<IAppOption>().refreshUserInfo();
        this.setData({ userInfo });
        wx.showToast({ title: '修改成功', icon: 'success' });
      },
    });
  },

  /** 清空本地数据，恢复示例菜单 */
  clearAllData() {
    wx.showModal({
      title: '清空本地数据',
      content: '菜品、点菜记录和个人资料都会恢复成初始状态，确定继续吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (!res.confirm) return;
        resetAllData();
        getApp<IAppOption>().refreshUserInfo();
        this.loadData();
        wx.showToast({ title: '已恢复初始数据', icon: 'success' });
      },
    });
  },
});
