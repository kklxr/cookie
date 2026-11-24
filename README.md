# 三餐四季 - 点菜微信小程序

一款面向情侣/家人的私人点菜小程序，解决每天"吃什么"的选择难题。

> **当前版本：纯本地版**
> 暂时不做后端，所有数据（菜品、点菜记录、个人资料）都存在小程序本机，图片也保存在本地文件系统。
> 没有任何网络请求，导入后即可完整体验；后续想接后端时，只需替换 `miniprogram/utils/storage.ts` 一处实现。
>
> - 本地数据层与机制说明：[docs/local-data.md](docs/local-data.md)
> - 发布上线清单（AppID、备案、隐私指引、提审）：[docs/release.md](docs/release.md)
> - 最初的产品/接口设计（含已暂缓的后端方案）：[docs/requirements.md](docs/requirements.md)

---

## 项目结构

```
test/
├── miniprogram/              # 小程序代码（miniprogramRoot）
│   ├── pages/
│   │   ├── home/             # 首页（Tab）：今日点菜、快捷入口、统计
│   │   ├── order/            # 点菜（Tab）：左右分栏选菜、购物确认
│   │   ├── dishes/           # 菜品库（Tab）：增删改查菜品
│   │   ├── history/          # 历史（Tab）：点菜记录，长按删除
│   │   ├── profile/          # 个人中心：本地资料、统计、清空数据
│   │   └── login/            # 首次使用引导：授权头像昵称
│   ├── components/
│   │   └── navigation-bar/   # 自定义导航栏（自定义 navigationStyle 用）
│   ├── utils/
│   │   ├── storage.ts        # ★ 本地数据层（代替后端接口）
│   │   ├── file.ts           # 图片保存到本地文件系统
│   │   ├── seed.ts           # 首次使用的示例分类/菜品
│   │   └── util.ts           # 纯函数：日期、餐次文案、默认头像
│   ├── assets/tab/           # TabBar 图标（当前为占位图）
│   ├── typings/              # 全局类型定义
│   ├── app.ts                # 入口：初始化本地数据
│   ├── app.json              # 页面、TabBar、渲染器配置
│   └── app.less              # 全局样式与变量
├── typings/                  # TypeScript 类型（含微信官方 wx 声明）
├── docs/
│   ├── local-data.md         # 本地数据方案 + 小程序开发机制说明
│   ├── release.md            # 发布上线清单（AppID/备案/隐私指引/提审）
│   └── requirements.md       # 需求文档（原始设计，含暂缓的后端部分）
├── ui/                       # 设计参考截图
├── project.config.json       # 微信开发者工具项目配置
├── tsconfig.json
└── package.json
```

---

## 快速开始

1. 打开**微信开发者工具** → 导入项目，选择本仓库根目录 `test/`（**不是** `miniprogram/`）
2. AppID 使用 `project.config.json` 里的，或换成你自己的
3. 确认已启用 TypeScript / Less 编译插件（`project.config.json` 里已配好）
4. 编译完成即可预览，**不需要启动任何后端服务**

首次编译时会自动写入示例数据：6 个分类、每类 3 道菜，可直接去点菜页体验。
首次进入会先到引导页设置头像和昵称（微信已不允许静默获取，需用户主动选择），设置完进入首页。

> 准备上线前，先按 [docs/release.md](docs/release.md) 确认 AppID 是否为正式号，并完成备案与隐私指引配置。

---

## 关于"微信登录"

微信从 2022-10 起收回了 `getUserInfo` / `getUserProfile` 的真实昵称头像（只会返回"微信用户"和灰色默认头像），
`wx.login()` 得到的 code 也必须由后端换 `openid`。因此本项目采用官方推荐的授权方式：

- `button open-type="chooseAvatar"` → 选微信头像/相册图
- `input type="nickname"` → 唤起微信昵称填写
- 结果存本地（`sf_user`），首页与个人中心展示

能力边界、完整时序、以及"以后接后端时登录该怎么写"见 [docs/local-data.md 第七章](docs/local-data.md)。

---

## 数据存在哪里

| 数据 | 存放位置 | 说明 |
|------|---------|------|
| 分类、菜品、点菜记录 | `wx.setStorageSync` | 对象数组，键名统一 `sf_` 前缀 |
| 用户昵称 | `wx.setStorageSync`（`sf_user`） | 个人资料 |
| 菜品图片、头像 | 小程序用户目录 `wx.env.USER_DATA_PATH/images/` | 用 `FileSystemManager.saveFileSync` 落盘，重启不丢 |

- Storage 键名：`sf_user`、`sf_categories`、`sf_dishes`、`sf_orders`、`sf_seq`（自增 id）、`sf_data_version`
- 首页「清空数据」或 个人中心「清空本地数据」可一键恢复初始状态（同时清掉本地图片文件）
- Storage 总量上限约 10MB（单 key 1MB），图片走文件系统，不占 Storage

原理与数据流详见 [docs/local-data.md](docs/local-data.md)。

---

## 页面功能

| 页面 | 功能 |
|------|------|
| 首次引导 | 未设置头像昵称时自动跳转，用户主动授权头像（`chooseAvatar`）与昵称（`type="nickname"`），存本地后进首页 |
| 首页 | 时段问候、我的头像昵称、今日点菜记录（支持一天多餐）、快捷入口、本月/累计统计与最常点菜品 |
| 点菜 | 左侧分类、右侧菜品，搜索（300ms 防抖）、点选与加减数量、确认弹窗（留言 + 餐次）后写入本地 |
| 菜品库 | 分类筛选、搜索、新增/编辑/删除菜品，拍照或相册选图（自动落盘并清理旧图） |
| 历史 | 全部点菜记录，按时间倒序，显示日期/餐次/时间/菜品/留言，长按删除，支持下拉刷新 |
| 个人中心 | 修改头像、昵称，查看统计，清空本地数据 |

与原方案相比已移除：后端服务、`wx.login` 换 token 的服务端登录、绑定关系页（邀请码/在一起天数）、图片上传接口、订阅消息空壳入口。
首页原来是「两个人 + 在一起天数」，单机版改为「我自己 + 数据统计」。

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | 微信小程序原生 · TypeScript · Less · Skyline 渲染 |
| 数据 | 本地 Storage + 本地文件系统（无后端、无数据库） |

---

## 常见改动指引

- **加字段/改结构**：改 `miniprogram/utils/storage.ts` 的读写逻辑，并把 `DATA_VERSION` 加 1（`initStorage()` 会在版本变化时重新初始化）
- **加示例菜**：改 `miniprogram/utils/seed.ts`
- **接后端**：保持页面调用方式不变，只把 `storage.ts` 里的函数改成 `wx.request` 调用即可（对照表见 [docs/local-data.md](docs/local-data.md)）
- **换 TabBar 图标**：替换 `miniprogram/assets/tab/` 下的 8 张 81×81 PNG

---

## TabBar 图标

当前为占位图。替换方式：

1. 准备 8 张 81×81 像素 PNG
2. 覆盖 `miniprogram/assets/tab/` 下文件：`home.png` / `home-active.png`、`order.png` / `order-active.png`、`dishes.png` / `dishes-active.png`、`history.png` / `history-active.png`
3. active 版用主色 `#5B8C5A`，普通版用 `#999999`
