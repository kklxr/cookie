# 三餐四季 - 点菜微信小程序

一款面向情侣/家人的私人点菜小程序，解决每天"吃什么"的选择难题。

---

## 项目结构

```
test/
├── miniprogram/          # 微信小程序前端
│   ├── pages/            # 页面
│   │   ├── home/         # 首页（Tab）
│   │   ├── order/        # 点菜（Tab）
│   │   ├── dishes/       # 菜品库（Tab）
│   │   ├── history/      # 历史（Tab）
│   │   ├── login/        # 首次登录引导
│   │   ├── profile/      # 个人中心
│   │   └── bindRelation/ # 绑定关系
│   ├── components/       # 组件（navigation-bar）
│   ├── utils/            # 工具函数（request、util）
│   ├── assets/tab/       # TabBar 图标
│   ├── app.ts            # 入口
│   ├── app.json          # 全局配置
│   └── app.less          # 全局样式
├── server/               # Node.js 后端
│   ├── src/
│   │   ├── app.ts        # Koa 入口
│   │   ├── config/       # 配置
│   │   ├── middleware/    # 中间件（auth、errorHandler、logger）
│   │   ├── routes/       # 路由
│   │   ├── controllers/  # 控制器
│   │   ├── models/       # 数据库模型（SQLite）
│   │   ├── services/     # 服务（微信登录、通知）
│   │   └── utils/        # 工具（response、token）
│   ├── data/             # SQLite 数据库文件（自动创建）
│   ├── uploads/          # 上传文件存储
│   │   ├── dishes/       # 菜品图片
│   │   └── avatars/      # 头像
│   └── package.json
└── docs/
    └── requirements.md   # 需求文档
```

---

## 快速启动

### 环境要求

- **Node.js** >= 16
- **微信开发者工具**（下载：https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html）

### 1. 启动后端服务

```bash
# 进入后端目录
cd server

# 安装依赖
npm install

# 开发模式启动（自动重启）
npm run dev
```

启动成功后会看到：

```
[三餐四季] 服务已启动: http://localhost:3000
[API] Base URL: http://localhost:3000/api
```

首次启动会自动创建 `data/database.sqlite` 数据库文件和所有表。

### 2. 启动前端小程序

1. 打开**微信开发者工具**
2. 导入项目，选择 `test/` 根目录（不是 miniprogram 目录）
3. AppID 使用 `project.config.json` 中已有的，或替换为你自己的
4. 确认编译器插件已启用 TypeScript 和 Less（已在 `project.config.json` 中配置）
5. 等待编译完成，即可预览

### 3. 开发模式测试登录

后端未配置微信 AppID/Secret 时，自动启用 **mock 登录模式**：

- 小程序调用 `wx.login()` 获取的 code 将直接作为用户标识
- 首次登录会自动注册用户并生成邀请码
- 在微信开发者工具中可直接使用

如需真实微信登录，配置环境变量：

```bash
# Windows
set WECHAT_APP_ID=你的AppID
set WECHAT_APP_SECRET=你的AppSecret
npm run dev

# Mac/Linux
WECHAT_APP_ID=你的AppID WECHAT_APP_SECRET=你的AppSecret npm run dev
```

---

## 使用流程

1. **首次打开**：自动跳转登录页，设置头像和昵称
2. **绑定关系**：首页 → 快捷操作 → 绑定关系 → 分享邀请码给对方
3. **对方绑定**：对方输入你的邀请码完成绑定（绑定后自动创建 6 个默认菜品分类）
4. **添加菜品**：菜品库 Tab → 点击右下角 "+" → 输入菜名、选分类、拍照/选图上传
5. **点菜**：点菜 Tab → 选择菜品和数量 → 确认点菜 → 添加留言
6. **查看历史**：历史 Tab 查看所有点菜记录

---

## 图片存储

当前版本图片存储在后端服务器本地 `server/uploads/` 目录下：

| 目录 | 用途 |
|------|------|
| `uploads/dishes/` | 菜品图片 |
| `uploads/avatars/` | 用户头像 |

文件命名格式：`{时间戳}_{随机字符串}.{扩展名}`

**迁移到云存储**时，只需修改以下两处：

1. **后端**：修改 `server/src/controllers/uploadController.ts` 和 `server/src/routes/upload.ts`，将文件上传目标改为云存储 SDK（如腾讯云 COS、阿里云 OSS），返回云端 URL
2. **前端**：无需修改，前端通过 `utils/util.ts` 中的 `getImageUrl()` 统一处理图片路径，只要后端返回的 URL 是完整的 https 地址，前端会自动适配

---

## API 接口一览

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/auth/login` | 微信登录 | 否 |
| GET | `/api/user/info` | 获取用户信息 | 是 |
| PUT | `/api/user/update` | 更新用户信息 | 是 |
| POST | `/api/relationship/bind` | 绑定关系 | 是 |
| GET | `/api/relationship/info` | 获取关系信息 | 是 |
| DELETE | `/api/relationship/unbind` | 解除绑定 | 是 |
| GET | `/api/categories` | 获取分类列表 | 是 |
| POST | `/api/categories` | 添加分类 | 是 |
| DELETE | `/api/categories/:id` | 删除分类 | 是 |
| GET | `/api/dishes` | 获取菜品列表 | 是 |
| GET | `/api/dishes/grouped` | 按分类分组获取菜品 | 是 |
| POST | `/api/dishes` | 添加菜品 | 是 |
| PUT | `/api/dishes/:id` | 更新菜品 | 是 |
| DELETE | `/api/dishes/:id` | 删除菜品 | 是 |
| POST | `/api/orders` | 提交点菜 | 是 |
| GET | `/api/orders/today` | 获取今日点菜 | 是 |
| GET | `/api/orders/history` | 获取历史记录 | 是 |
| DELETE | `/api/orders/:id` | 删除点菜记录 | 是 |
| GET | `/api/orders/stats` | 本月统计 | 是 |
| POST | `/api/upload/image` | 上传图片 | 是 |

详细接口文档见 `docs/requirements.md` 第六章。

---

## 常用命令

```bash
# 后端
cd server
npm run dev       # 开发模式（热重启）
npm run build     # 编译 TypeScript
npm start         # 生产模式启动

# 重置数据库（删除后重启会自动重建）
rm server/data/database.sqlite
```

---

## TabBar 图标

当前使用 1x1 像素占位图标。替换方式：

1. 准备 8 张 81×81 像素的 PNG 图标
2. 替换 `miniprogram/assets/tab/` 目录下的文件：
   - `home.png` / `home-active.png`
   - `order.png` / `order-active.png`
   - `dishes.png` / `dishes-active.png`
   - `history.png` / `history-active.png`
3. active 版本建议使用主色 `#5B8C5A`，普通版本使用灰色 `#999999`

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | 微信小程序原生 · TypeScript · Less · Skyline 渲染 |
| 后端 | Node.js · Koa2 · TypeScript |
| 数据库 | SQLite（better-sqlite3） |
| 认证 | JWT（jsonwebtoken） |
| 文件上传 | @koa/multer · 本地存储（可迁移云存储） |
