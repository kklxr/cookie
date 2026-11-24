/**
 * 示例数据 - 三餐四季
 *
 * 首次打开小程序时，由 utils/storage.ts 写入本地存储，
 * 让点菜页立刻有内容可点。用户可以随意增删改。
 */

/** 示例分类（含该分类下的示例菜品） */
interface ISeedCategory {
  name: string;
  icon: string;
  dishes: Array<{ name: string; tag?: string }>;
}

export const SEED_CATEGORIES: ISeedCategory[] = [
  {
    name: '荤菜',
    icon: '🥩',
    dishes: [
      { name: '红烧肉', tag: '招牌' },
      { name: '可乐鸡翅' },
      { name: '回锅肉' },
    ],
  },
  {
    name: '素菜',
    icon: '🥬',
    dishes: [
      { name: '蒜蓉西兰花' },
      { name: '手撕包菜' },
      { name: '清炒油麦菜' },
    ],
  },
  {
    name: '汤类',
    icon: '🍲',
    dishes: [
      { name: '番茄蛋汤' },
      { name: '玉米排骨汤' },
      { name: '紫菜蛋花汤' },
    ],
  },
  {
    name: '主食',
    icon: '🍚',
    dishes: [
      { name: '蛋炒饭' },
      { name: '白米饭' },
      { name: '扬州炒饭' },
    ],
  },
  {
    name: '面食',
    icon: '🍜',
    dishes: [
      { name: '西红柿鸡蛋面' },
      { name: '葱油拌面' },
      { name: '阳春面' },
    ],
  },
  {
    name: '凉菜',
    icon: '🥗',
    dishes: [
      { name: '拍黄瓜' },
      { name: '凉拌木耳' },
      { name: '皮蛋豆腐' },
    ],
  },
];
