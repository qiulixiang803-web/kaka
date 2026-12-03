import type { FoodCategory } from "@/lib/types";

export type FoodRef = { name: string; category: FoodCategory; emoji: string };

// 只存名称、类别、emoji，不存任何数值字段
export const FOODS: FoodRef[] = [
  { name: "米饭", category: "staple", emoji: "🍚" },
  { name: "牛肉面", category: "staple", emoji: "🍜" },
  { name: "番茄炒蛋", category: "veggie", emoji: "🍅" },
  { name: "青椒肉丝", category: "meat", emoji: "🫑" },
  { name: "宫保鸡丁", category: "meat", emoji: "🍗" },
  { name: "鱼香肉丝", category: "meat", emoji: "🥢" },
  { name: "麻婆豆腐", category: "veggie", emoji: "🌶️" },
  { name: "红烧肉", category: "meat", emoji: "🍖" },
  { name: "糖醋排骨", category: "meat", emoji: "🍖" },
  { name: "清炒时蔬", category: "veggie", emoji: "🥬" },
  { name: "蒜蓉西兰花", category: "veggie", emoji: "🥦" },
  { name: "凉拌黄瓜", category: "veggie", emoji: "🥒" },
  { name: "酸辣土豆丝", category: "veggie", emoji: "🥔" },
  { name: "地三鲜", category: "veggie", emoji: "🍆" },
  { name: "水煮鱼", category: "meat", emoji: "🐟" },
  { name: "可乐鸡翅", category: "meat", emoji: "🍗" },
  { name: "黄焖鸡米饭", category: "staple", emoji: "🍛" },
  { name: "盖浇饭", category: "staple", emoji: "🍛" },
  { name: "蛋炒饭", category: "staple", emoji: "🍳" },
  { name: "饺子", category: "staple", emoji: "🥟" },
  { name: "小笼包", category: "staple", emoji: "🥟" },
  { name: "肉包子", category: "staple", emoji: "🥯" },
  { name: "馒头", category: "staple", emoji: "🍞" },
  { name: "煎饼果子", category: "staple", emoji: "🌯" },
  { name: "油条", category: "staple", emoji: "🥖" },
  { name: "豆浆", category: "drink", emoji: "🥛" },
  { name: "白粥", category: "soup", emoji: "🥣" },
  { name: "皮蛋瘦肉粥", category: "soup", emoji: "🥣" },
  { name: "茶叶蛋", category: "snack", emoji: "🥚" },
  { name: "螺蛳粉", category: "staple", emoji: "🍜" },
  { name: "酸辣粉", category: "staple", emoji: "🍜" },
  { name: "麻辣烫", category: "staple", emoji: "🍲" },
  { name: "火锅", category: "other", emoji: "🍲" },
  { name: "烤串", category: "meat", emoji: "🍢" },
  { name: "炸鸡", category: "meat", emoji: "🍗" },
  { name: "汉堡", category: "staple", emoji: "🍔" },
  { name: "薯条", category: "snack", emoji: "🍟" },
  { name: "披萨", category: "staple", emoji: "🍕" },
  { name: "寿司", category: "staple", emoji: "🍣" },
  { name: "拉面", category: "staple", emoji: "🍜" },
  { name: "沙拉", category: "veggie", emoji: "🥗" },
  { name: "三明治", category: "staple", emoji: "🥪" },
  { name: "意面", category: "staple", emoji: "🍝" },
  { name: "煎蛋", category: "meat", emoji: "🍳" },
  { name: "紫菜蛋花汤", category: "soup", emoji: "🍵" },
  { name: "番茄牛腩汤", category: "soup", emoji: "🍲" },
  { name: "玉米排骨汤", category: "soup", emoji: "🌽" },
  { name: "苹果", category: "fruit", emoji: "🍎" },
  { name: "香蕉", category: "fruit", emoji: "🍌" },
  { name: "橙子", category: "fruit", emoji: "🍊" },
  { name: "葡萄", category: "fruit", emoji: "🍇" },
  { name: "西瓜", category: "fruit", emoji: "🍉" },
  { name: "草莓", category: "fruit", emoji: "🍓" },
  { name: "芒果", category: "fruit", emoji: "🥭" },
  { name: "珍珠奶茶", category: "drink", emoji: "🧋" },
  { name: "美式咖啡", category: "drink", emoji: "☕" },
  { name: "拿铁", category: "drink", emoji: "☕" },
  { name: "柠檬茶", category: "drink", emoji: "🍋" },
  { name: "酸奶", category: "drink", emoji: "🥛" },
  { name: "可乐", category: "drink", emoji: "🥤" },
  { name: "绿茶", category: "drink", emoji: "🍵" },
  { name: "蛋糕", category: "dessert", emoji: "🍰" },
  { name: "冰淇淋", category: "dessert", emoji: "🍦" },
  { name: "甜甜圈", category: "dessert", emoji: "🍩" },
  { name: "双皮奶", category: "dessert", emoji: "🍮" },
  { name: "巧克力", category: "dessert", emoji: "🍫" },
  { name: "饼干", category: "snack", emoji: "🍪" },
  { name: "坚果", category: "snack", emoji: "🥜" },
  { name: "薯片", category: "snack", emoji: "🥔" },
];

export const CATEGORY_LABEL: Record<FoodCategory, string> = {
  staple: "主食",
  meat: "肉蛋",
  veggie: "蔬菜",
  fruit: "水果",
  drink: "饮品",
  dessert: "甜点",
  snack: "零食",
  soup: "汤粥",
  other: "其他",
};

export const CATEGORY_EMOJI: Record<FoodCategory, string> = {
  staple: "🍚",
  meat: "🍗",
  veggie: "🥬",
  fruit: "🍎",
  drink: "🥤",
  dessert: "🍰",
  snack: "🍪",
  soup: "🥣",
  other: "🍽️",
};

export function findFood(name: string): FoodRef | undefined {
  return FOODS.find((f) => f.name === name) ?? FOODS.find((f) => name.includes(f.name) || f.name.includes(name));
}

export function emojiFor(name: string, category?: FoodCategory): string {
  return findFood(name)?.emoji ?? CATEGORY_EMOJI[category ?? "other"];
}
