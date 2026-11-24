// app.ts
// 三餐四季 - 点菜微信小程序
//
// 没有后端：onLaunch 只做两件事
//   1. 初始化本地数据（首次打开写入示例分类/菜品）
//   2. 把用户资料读进 globalData，供各页面使用

import { initStorage, getUserInfo } from './utils/storage';

App<IAppOption>({
  globalData: {
    userInfo: {
      nickname: '',
      avatarUrl: '',
      createdAt: '',
    },
  },

  onLaunch() {
    initStorage();
    this.refreshUserInfo();
  },

  /** 从本地存储重新读取用户资料 */
  refreshUserInfo() {
    this.globalData.userInfo = getUserInfo();
  },
});
