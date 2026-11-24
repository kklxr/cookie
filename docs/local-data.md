# 本地数据方案 & 小程序开发机制

这份文档回答两件事：

1. 本项目「不做后端、数据都存本地」是怎么落地的；
2. 微信小程序的运行机制，以及为什么代码要这么写。

---

## 一、先理解小程序是怎么跑起来的

### 1.1 双线程模型

小程序不是浏览器页面，它分成两个线程：

```
┌──────────────── 逻辑层（JSCore）────────────────┐
│  app.ts / 各页面 .ts / utils/*.ts                │
│  处理数据、发请求、读写 Storage、调用 wx.* API     │
└──────────────────────┬──────────────────────────┘
                       │  setData({...})  单向传递
                       ▼
┌──────────────── 渲染层（WebView 或 Skyline）─────┐
│  .wxml 结构 + .less 样式                         │
│  只负责把数据画出来，不能直接改数据                │
└──────────────────────────────────────────────────┘
```

关键推论：

- **逻辑层改数据 → 必须调 `setData()`**，渲染层才会更新。直接 `this.data.foo = 1` 会改掉内存里的值，但界面不动。
- **渲染层不能调用 JS 函数**。WXML 里只能写简单表达式（`{{a + b}}`、`{{a ? x : y}}`），不能写 `{{format(x)}}`。
  所以本项目把「是否选中」提前算好成一个字段 `selectedQuantity` 再渲染，见 `order.ts` 的 `mergeSelectionIntoDishes()`。
- 两个线程通信有成本，`setData` 的数据量越大越慢。所以只 setData 变化的部分、避免整个大数组反复传。

### 1.2 一个页面由四个文件组成

| 文件 | 作用 | 本项目示例 |
|------|------|-----------|
| `.wxml` | 结构（相当于 HTML），用 `{{}}` 绑定数据 | `pages/home/home.wxml` |
| `.less` | 样式（编译成 wxss）。支持变量、嵌套、`@import` | `pages/home/home.less` 里 `@import '../../app.less'` 复用全局变量 |
| `.ts` | 逻辑：`Page({ data, 生命周期, 事件处理 })` | `pages/home/home.ts` |
| `.json` | 页面配置（引入组件、下拉刷新等） | `pages/history/history.json` 里 `enablePullDownRefresh: true` |

TypeScript 和 Less 不是小程序原生支持的，是在 `project.config.json` 里开了编译器插件：

```json
"useCompilerPlugins": ["typescript", "less"]
```

开发者工具编译时会把 `.ts` 转成 `.js`、`.less` 转成 `.wxss`，所以**不要手动创建同名的 .js/.wxss**，会冲突。

全局还有三个文件：`app.ts`（入口）、`app.json`（页面列表/TabBar/窗口配置）、`app.less`（全局样式）。

> `app.json` 的 `pages` 数组是**路由表**，没写进去的页面无法跳转；`tabBar.list` 里的页面只能用 `wx.switchTab` 跳，其它页面用 `wx.navigateTo`。

### 1.3 生命周期：一个页面被打开的完整顺序

```
App.onLaunch        ← 小程序启动，全局只跑一次（本项目在这里初始化本地数据）
  ↓
Page.onLoad         ← 页面加载，接收路由参数，只跑一次
  ↓
Page.onShow         ← 页面显示（每次切回来都会再跑！）
  ↓
Page.onReady        ← 首次渲染完成
  ⋮
Page.onHide / onUnload
```

本项目所有页面都在 `onShow` 里读数据，原因很实际：

- 在「菜品库」加了菜，切到「点菜」页时 `onShow` 再跑一次，数据才是新的；
- 如果只在 `onLoad` 读一次，就得靠事件/全局状态手动通知刷新，复杂度高。

`utils/storage.ts` 的读操作是同步的，所以收到数据后直接 `setData`，页面里看不到 `await`/`Promise`。

### 1.4 事件与 dataset

```xml
<view data-id="{{dish.id}}" bindtap="toggleDish">点我</view>
```

```ts
toggleDish(e: WechatMiniprogram.CustomEvent) {
  const id = e.currentTarget.dataset.id as number; // data-id 里的值
}
```

- `bindtap` 会冒泡，`catchtap` 阻止冒泡。本项目弹窗用 `catchtap="preventClose"` 挡住遮罩的关闭事件。
- `data-*` 上的值通过 `e.currentTarget.dataset.xxx` 取；`data-id` → `dataset.id`（中划线会转驼峰）。
- 自定义组件传值用属性：`<navigation-bar title="三餐四季" back="{{true}}" />`，组件里用 `properties` 声明。

### 1.5 尺寸单位

样式里统一用 `rpx`：屏幕宽度固定为 750rpx，1rpx ≈ 屏幕宽/750。设计稿按 750px 宽标注时，数字可直接照抄。

---

## 二、本地数据层怎么设计的

### 2.1 分层

```
页面 (pages/*.ts)
   │  只调用函数，不碰 wx.getStorageSync
   ▼
数据层 (utils/storage.ts)          ← 唯一知道"数据存在哪"的地方
   │  wx.setStorageSync / wx.getStorageSync
   ▼
小程序 Storage（键值存储，总量约 10MB）

页面 → utils/file.ts → FileSystemManager → 本地文件（图片、头像）
```

这样分层的好处：**以后接后端，只改 `storage.ts` 一个文件**，页面代码几乎不动。原来的 `utils/request.ts` 就是被它替代掉的。

### 2.2 数据结构与键名

| 键 | 内容 | 类型 |
|----|------|------|
| `sf_user` | 昵称、头像路径、首次使用时间 | `IUserInfo` |
| `sf_categories` | 分类数组 | `ICategory[]` |
| `sf_dishes` | 菜品数组（含 `orderCount`） | `IDish[]` |
| `sf_orders` | 点菜记录数组（新的在前） | `IOrder[]` |
| `sf_seq` | 自增 id 序列，保证 id 全局唯一 | `number` |
| `sf_data_version` | 数据结构版本号 | `number` |

三个设计点：

1. **一个业务集合一个 key，存整个数组**。数据量小（几十到几百条）时最简单，读一次全量再在内存里过滤排序。
   数据涨到几千条再考虑拆表/分页。
2. **统一的读写兜底**：`readValue()` 捕获异常并给默认值，`writeValue()` 失败时提示，页面不用到处 try/catch。
3. **版本号 + 首次初始化**：`initStorage()` 在 `App.onLaunch` 跑一次，版本号不一致就写入示例数据。
   以后改字段结构，把 `DATA_VERSION` 加 1，并在 `initStorage()` 里补迁移逻辑（当前是直接重建，够用就好）。

### 2.3 为什么图片不能只存 `tempFilePath`

`wx.chooseMedia` / `chooseAvatar` 返回的是**临时文件路径**，小程序重启或一段时间后会被清理，图片就变成空白。

所以 `utils/file.ts` 做了一次「转存」：

```ts
fs.saveFileSync(tempFilePath, `${wx.env.USER_DATA_PATH}/images/dish_1234.jpg`);
```

- `wx.env.USER_DATA_PATH` 是小程序专属目录，卸载小程序才会清空，返回的路径可直接给 `<image src>` 用；
- 保存成功后把**新路径**写进 Storage；
- 换图/删菜时用 `removeLocalFile()` 删掉旧文件，避免文件越存越多。

### 2.4 一次「点菜」的完整数据流

```
用户在 order 页勾菜
  └─ selectedDishes: { [dishId]: { dish, quantity } }   存在页面 data 里
     └─ 点「确认」→ submitOrder()
        └─ addOrder({ dishes, comment, mealType })        utils/storage.ts
           ├─ 用菜品表把 dishId 解析成 菜名/图片/份数      （下单快照，之后改菜名不影响历史记录）
           ├─ 对应菜品 orderCount + 1                     （点菜页「已点 N 次」用它）
           └─ 记录 unshift 进 sf_orders，并按时间倒序
        └─ 清空选中态 + 重新 loadDishes()（刷新「已点 N 次」）

切到首页
  └─ onShow → refreshPage()
     ├─ listTodayOrders()  → 过滤出今天的记录 → WXML 渲染今日点菜
     └─ getStats()         → 本月次数、累计、最常点的菜
```

---

## 三、原接口 → 现本地函数的对照

| 原后端接口 | 现在的函数（`utils/storage.ts`） |
|-----------|--------------------------------|
| `POST /api/auth/login` | 不需要（无账号体系） |
| `GET /api/user/info` | `getUserInfo()` |
| `PUT /api/user/update` | `updateUserInfo(patch)` |
| `GET/POST/DELETE /api/relationship/*` | 已删除（单机版无绑定关系） |
| `GET /api/categories` | `listCategories()` |
| `GET /api/dishes` | `listDishes({ categoryId, keyword })` |
| `GET /api/dishes/grouped` | `groupDishes()` |
| `POST /api/dishes` | `addDish(input)` |
| `PUT /api/dishes/:id` | `updateDish(id, patch)` |
| `DELETE /api/dishes/:id` | `deleteDish(id)` |
| `POST /api/orders` | `addOrder(input)` |
| `GET /api/orders/today` | `listTodayOrders()` |
| `GET /api/orders/history` | `listOrders()` |
| `DELETE /api/orders/:id` | `deleteOrder(id)` |
| `GET /api/orders/stats` | `getStats()` |
| `POST /api/upload/image` | `saveLocalImage(tempFilePath)`（`utils/file.ts`） |

---

## 四、以后想接后端，改哪里

1. `utils/storage.ts`：把函数内部实现换成 `wx.request`，**保持函数名和返回类型不变**。
   例如 `listDishes()` 变成 `Promise<IDish[]>`，页面调用处加 `await` 即可 —— 这也是唯一需要改页面的地方。
2. `utils/file.ts`：`saveLocalImage()` 改成 `wx.uploadFile()`，返回云端 URL。
3. 需要登录时再恢复 `token` 概念：`app.ts` 的 `globalData` 加回 `token`，`wx.request` 的 header 带上它。
4. 图片 URL：如果后端返回相对路径，前端要拼 `baseUrl`（这次删掉的 `getImageUrl()` 会重新需要）。

---

## 五、容易踩的坑

| 坑 | 说明 |
|----|------|
| 直接改 `this.data` | 数据变了但界面不刷新，必须 `setData` |
| WXML 里调用函数 | 不支持，要在 ts 里算好字段再渲染（如 `selectedQuantity`） |
| `setData` 存函数/Date 对象 | data 只适合放可 JSON 序列化的数据，日期用字符串 |
| Tab 页用 `navigateTo` | 会失败，Tab 页必须 `wx.switchTab` |
| 忘了在 `app.json.pages` 注册 | 页面文件存在也跳不过去 |
| 手写同名 `.js` / `.wxss` | 会和编译产物冲突，删掉 |
| 用 `tempFilePath` 长期显示 | 临时文件会被清理，要 `saveFileSync` 转存 |
| 大数组整体 `setData` | 通信开销大，只传变化的部分 |
| 自定义导航栏 | `app.json` 里 `navigationStyle: custom` 后，状态栏高度、胶囊避让都要自己算，见 `components/navigation-bar/` |
| Storage 超限 | 总量约 10MB、单 key 1MB，大数据别塞 Storage（图片已走文件系统） |

---

## 六、本项目的文件职责速查

| 文件 | 职责 |
|------|------|
| `miniprogram/app.ts` | 入口：`onLaunch` 初始化本地数据、把用户资料放进 `globalData` |
| `miniprogram/pages/login/` | 首次使用引导：用户主动授权头像昵称，存本地 |
| `miniprogram/utils/storage.ts` | 数据层：分类/菜品/点菜/用户/统计/重置，全部本地 |
| `miniprogram/utils/seed.ts` | 首次使用的示例分类与菜品 |
| `miniprogram/utils/file.ts` | 图片落盘与删除 |
| `miniprogram/utils/util.ts` | 纯函数：日期文案、餐次文案、默认头像 |
| `miniprogram/typings/index.d.ts` | 全局类型（`IUserInfo`、`IDish`、`IOrder`…），`typings/index.d.ts` 保持同步 |

---

## 七、头像和昵称是怎么拿到的（所谓"微信登录"）

### 7.1 先认清三个能力的变化

| 能力 | 现在还能用吗 | 说明 |
|------|-------------|------|
| `wx.login()` | 可用 | 只返回临时 **code**（5 分钟有效、一次一换）。必须由**后端**用 AppSecret 换 `openid`/`session_key`，前端拿 code 什么也做不了 |
| `wx.getUserInfo()` / `wx.getUserProfile()` | **已失效** | 2022-10-25 起微信收回：昵称统一返回"微信用户"，头像返回灰色默认图 |
| `button open-type="chooseAvatar"` + `input type="nickname"` | **当前唯一合规方式** | 用户点按钮选头像（可直接选微信头像），输入框聚焦时唤起微信昵称填写 |

结论：**"静默登录并自动拿到头像昵称"这条路已经被微信封了**，任何教程里写 `getUserProfile` 直接拿真实昵称的方案现在都是失效的。
本项目做的是：首次进入 → 引导页让用户主动授权 → 存本地 → 首页展示。

### 7.2 本项目的实现路径

```
home.onShow → refreshPage()
  ├─ 昵称和头像都为空（首次使用）→ wx.redirectTo('/pages/login/login')
  └─ 已有资料 → 正常渲染

login 页
  ├─ <button open-type="chooseAvatar" bindchooseavatar="onChooseAvatar">  选头像（临时路径，仅预览）
  ├─ <input type="nickname" bindinput/bindblur/bindchange>                填昵称（自动填充靠 blur/change 兜底）
  └─ 提交 → saveLocalImage(临时路径) → updateUserInfo({ nickname, avatarUrl })
            → app.refreshUserInfo() → wx.switchTab('/pages/home/home')
```

两个细节很重要：

1. **`type="nickname"` 的自动填充不触发 `bindinput`**，只触发 `bindblur` / `bindchange`，所以三个事件都要绑，否则用户点了微信昵称却没生效。
2. **`chooseAvatar` 给的是临时路径**，必须经 `saveLocalImage()` 转存（见第二章 2.3），否则重启后头像变空白。

### 7.3 以后接了后端，完整登录该怎么写

前端只需要这三步（其余都在服务端）：

```ts
// 1. 拿 code
const { code } = await wx.login();

// 2. 发给自己的后端，换自己的登录态（token）
const res = await wx.request({
  url: 'https://your-api.com/api/auth/login',
  method: 'POST',
  data: { code },
});
// res.data.data = { token, userInfo }

// 3. 存 token，之后每个请求带 Authorization: Bearer <token>
wx.setStorageSync('token', res.data.data.token);
```

服务端要做的事（缺一不可）：

```
用 code + AppID + AppSecret 请求
https://api.weixin.qq.com/sns/jscode2session?appid=&secret=&js_code=&grant_type=authorization_code
→ 拿到 openid（用户在本小程序的唯一标识）
→ 查库/建用户 → 签发自己的 token 返回
```

注意：**openid 不是昵称头像**。真要展示头像昵称，仍然要靠 7.1 里的 `chooseAvatar` + `type="nickname"` 让用户填一次，然后随请求存到后端。
`wx.login` 只解决"这个用户是谁（openid）"，不解决"他叫什么、长什么样"。
