/**
 * 工具函数 - 三餐四季
 *
 * 只保留纯函数（格式化、文案映射），不做任何数据读写。
 */

/** 默认头像（灰色圆形，避免空头像报错） */
export const DEFAULT_AVATAR =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iI0RFRERFQiIvPjwvc3ZnPg==';

/** 餐次文案映射 */
const MEAL_TYPE_TEXT: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  other: '其他',
};

/**
 * 餐次枚举转中文
 * @param mealType breakfast / lunch / dinner / other
 */
export function getMealText(mealType?: string): string {
  if (!mealType) return '';
  return MEAL_TYPE_TEXT[mealType] || '其他';
}

/**
 * 智能日期格式化：今天 / 昨天 / 前天 / 具体日期
 * @param dateStr ISO 日期字符串
 */
export function formatDateText(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diff = Math.round((startOfToday - startOfDate) / (24 * 60 * 60 * 1000));

  if (diff === 0) return '今天';
  if (diff === 1) return '昨天';
  if (diff === 2) return '前天';
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

/**
 * 提取时间 HH:mm
 * @param dateStr ISO 日期字符串
 */
export function formatTimeText(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${hour}:${minute}`;
}

/**
 * 从某个时间点到今天经过了多少天（含当天，最小为 1）
 * @param dateStr ISO 日期字符串
 */
export function daysSince(dateStr: string): number {
  if (!dateStr) return 1;
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return 1;
  const diff = Date.now() - date.getTime();
  return Math.max(1, Math.floor(diff / (24 * 60 * 60 * 1000)) + 1);
}
