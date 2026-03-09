/**
 * 封装 wx.request 请求工具
 * 自动带上 token，统一错误处理
 */

const app = getApp<IAppOption>();

/** 请求配置 */
interface RequestOptions {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: any;
  header?: Record<string, string>;
}

/** API 响应结构 */
interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
}

/**
 * 发起请求
 * @param options 请求配置
 * @returns Promise<ApiResponse<T>>
 */
export function request<T = any>(options: RequestOptions): Promise<ApiResponse<T>> {
  const baseUrl = app.globalData.baseUrl;
  const token = app.globalData.token;

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${baseUrl}${options.url}`,
      method: options.method || 'GET',
      data: options.data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : '',
        ...options.header
      },
      success: (res: any) => {
        const data = res.data as ApiResponse<T>;
        if (data.code === 0) {
          resolve(data);
        } else if (data.code === 1002) {
          // token 失效，跳转登录
          wx.removeStorageSync('token');
          wx.redirectTo({ url: '/pages/login/login' });
          reject(data);
        } else {
          wx.showToast({ title: data.message, icon: 'none' });
          reject(data);
        }
      },
      fail: (err) => {
        wx.showToast({ title: '网络异常', icon: 'none' });
        reject(err);
      }
    });
  });
}

/**
 * 上传图片
 * @param filePath 本地图片路径
 * @returns Promise<string> 返回图片 URL
 */
export function uploadImage(filePath: string): Promise<string> {
  const baseUrl = app.globalData.baseUrl;
  const token = app.globalData.token;

  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${baseUrl}/api/upload/image`,
      filePath,
      name: 'file',
      header: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        const data = JSON.parse(res.data);
        if (data.code === 0) {
          resolve(data.data.url);
        } else {
          wx.showToast({ title: data.message, icon: 'none' });
          reject(data);
        }
      },
      fail: (err) => {
        wx.showToast({ title: '上传失败', icon: 'none' });
        reject(err);
      }
    });
  });
}
