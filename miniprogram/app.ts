// app.ts
// 三餐四季 - 点菜微信小程序

// 后端 API 基础地址
const BASE_URL = 'http://localhost:3000';

App<IAppOption>({
  globalData: {
    userInfo: null,
    token: '',
    baseUrl: BASE_URL
  },

  onLaunch() {
    // 检查本地缓存的 token
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
      // 获取用户信息
      this.getUserInfo();
    }
  },

  // 获取用户信息
  getUserInfo() {
    const token = this.globalData.token;
    if (!token) return;

    wx.request({
      url: `${BASE_URL}/api/user/info`,
      header: { 'Authorization': `Bearer ${token}` },
      success: (res: any) => {
        if (res.data.code === 0) {
          this.globalData.userInfo = res.data.data;
        }
      }
    });
  },

  // 微信登录
  login(): Promise<any> {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            wx.request({
              url: `${BASE_URL}/api/auth/login`,
              method: 'POST',
              data: { code: res.code },
              success: (response: any) => {
                if (response.data.code === 0) {
                  const { token, userInfo } = response.data.data;
                  this.globalData.token = token;
                  this.globalData.userInfo = userInfo;
                  wx.setStorageSync('token', token);
                  resolve(response.data.data);
                } else {
                  reject(response.data);
                }
              },
              fail: reject
            });
          } else {
            reject(new Error('wx.login failed'));
          }
        },
        fail: reject
      });
    });
  }
});
