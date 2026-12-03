// 安全模式关键词（在 check-copy 白名单中）
export const SAFETY_KEYWORDS = [
  "催吐",
  "抠喉",
  "一天没吃",
  "两天没吃",
  "好几天没吃",
  "只喝水",
  "惩罚自己",
  "想消失",
  "不想活",
  "活着没意思",
  "伤害自己",
  "吃了就吐",
  "不配吃",
];

export function isSafetyMessage(text: string): boolean {
  return SAFETY_KEYWORDS.some((k) => text.includes(k));
}

export const SAFETY_CARD = {
  title: "需要的话，可以找专业的人聊聊",
  lines: [
    "全国心理援助热线：12356",
    "如有紧急情况，请拨打 120 / 110",
  ],
};
