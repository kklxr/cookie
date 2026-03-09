/**
 * 应用配置文件
 * 包含端口、JWT、微信、数据库、上传等配置
 */
export default {
  port: 3000,
  jwt: {
    secret: 'san-can-si-ji-secret-key-2026',
    expiresIn: '30d'
  },
  wechat: {
    appId: process.env.WECHAT_APP_ID || '',
    appSecret: process.env.WECHAT_APP_SECRET || ''
  },
  db: {
    path: './data/database.sqlite'
  },
  upload: {
    maxSize: 5 * 1024 * 1024,  // 5MB
    allowTypes: ['image/jpeg', 'image/png', 'image/webp'],
    dir: './uploads'
  }
};
