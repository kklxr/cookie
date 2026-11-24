/**
 * 自定义导航栏（保留小程序官方 weui 结构，按本项目的实际用法精简）
 *
 * 用法：<navigation-bar title="三餐四季" back="{{true}}" color="white" background="#5B8C5A" />
 * 页面用了自定义导航栏（app.json 里 navigationStyle: custom），
 * 所以需要自己处理状态栏高度和胶囊按钮的位置。
 */
Component({
  properties: {
    /** 标题文字 */
    title: {
      type: String,
      value: '',
    },
    /** 背景色或渐变，直接写进 style */
    background: {
      type: String,
      value: '',
    },
    /** 标题颜色 */
    color: {
      type: String,
      value: '',
    },
    /** 是否显示左上角返回按钮 */
    back: {
      type: Boolean,
      value: true,
    },
  },

  data: {
    /** 是否 iOS（iOS 与 Android 的状态栏高度处理不同） */
    ios: false,
    /** 右侧留出胶囊按钮的位置 */
    innerPaddingRight: '',
    /** 左侧宽度，保证标题居中 */
    leftWidth: '',
    /** 状态栏占位（Android / 开发者工具需要） */
    safeAreaTop: '',
  },

  lifetimes: {
    attached() {
      // 胶囊按钮位置，用于给导航栏留出避让空间
      const rect = wx.getMenuButtonBoundingClientRect();
      wx.getSystemInfo({
        success: (res) => {
          const isAndroid = res.platform === 'android';
          const isDevtools = res.platform === 'devtools';
          this.setData({
            ios: !isAndroid,
            innerPaddingRight: `padding-right: ${res.windowWidth - rect.left}px`,
            leftWidth: `width: ${res.windowWidth - rect.left}px`,
            safeAreaTop:
              isDevtools || isAndroid
                ? `height: calc(var(--height) + ${res.safeArea.top}px); padding-top: ${res.safeArea.top}px`
                : '',
          });
        },
      });
    },
  },

  methods: {
    /** 返回上一页 */
    back() {
      wx.navigateBack({ delta: 1 });
    },
  },
});
