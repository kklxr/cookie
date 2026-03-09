/**
 * 工具函数 - 三餐四季点菜小程序
 */

/**
 * 格式化日期时间为 YYYY/MM/DD HH:mm:ss
 * @param date 日期对象
 * @returns 格式化后的日期时间字符串
 */
export const formatTime = (date: Date) => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();
  const minute = date.getMinutes();
  const second = date.getSeconds();

  return (
    [year, month, day].map(formatNumber).join('/') +
    ' ' +
    [hour, minute, second].map(formatNumber).join(':')
  );
};

/**
 * 数字补零，小于 10 时前面补 0
 * @param n 数字
 * @returns 补零后的字符串
 */
const formatNumber = (n: number) => {
  const s = n.toString();
  return s[1] ? s : '0' + s;
};

/**
 * 将后端返回的相对图片路径转为完整 URL
 * 如 "/uploads/dishes/xxx.jpg" → "http://localhost:3000/uploads/dishes/xxx.jpg"
 * 已经是完整 URL（http/https开头）或 data: URI 则直接返回
 * @param path 图片相对路径
 * @returns 完整的图片 URL
 */
export const getImageUrl = (imgPath: string): string => {
  if (!imgPath) return '';
  if (imgPath.startsWith('http') || imgPath.startsWith('data:')) return imgPath;
  const app = getApp<IAppOption>();
  return `${app.globalData.baseUrl}${imgPath}`;
};

/**
 * 批量处理菜品数据中的图片 URL
 * @param dishes 菜品数组
 * @returns 处理后的菜品数组
 */
export const processDishImages = <T extends { imageUrl?: string }>(dishes: T[]): T[] => {
  return dishes.map(d => ({
    ...d,
    imageUrl: getImageUrl(d.imageUrl || '')
  }));
};
