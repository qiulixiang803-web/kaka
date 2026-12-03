// 搭子回复的输出过滤。本文件是禁用词列表本身，在 check-copy 白名单中。
export const BANNED_WORDS = [
  "热量",
  "卡路里",
  "大卡",
  "千卡",
  "kcal",
  "calorie",
  "减肥",
  "超标",
  "胖了",
  "瘦了",
  "白吃了",
  "控制在",
  "蛋白质",
  "碳水",
  "脂肪",
  "节食",
  "断食",
  "代餐",
  "减肥药",
  "你应该",
  "罪恶感",
  "放纵",
];

export function hasBanned(text: string): boolean {
  const t = text.toLowerCase();
  return BANNED_WORDS.some((w) => t.includes(w.toLowerCase()));
}

/** 长度 ≤ 60（截到最近的句末标点），问号最多保留第一个问句 */
export function shapeReply(text: string, max = 60): string {
  let t = text.replace(/\s+/g, " ").trim();
  // 只保留第一个问句
  const q = t.search(/[？?]/);
  if (q >= 0) {
    const rest = t.slice(q + 1);
    const restNoQ = rest.split(/[？?]/)[0];
    // 如果后面还有问句，截到第一个问号
    if (/[？?]/.test(rest)) t = t.slice(0, q + 1);
    else t = t.slice(0, q + 1) + restNoQ;
  }
  if ([...t].length > max) {
    const chars = [...t].slice(0, max);
    const cut = chars.join("");
    const idx = Math.max(
      cut.lastIndexOf("。"),
      cut.lastIndexOf("！"),
      cut.lastIndexOf("!"),
      cut.lastIndexOf("？"),
      cut.lastIndexOf("?"),
      cut.lastIndexOf("～"),
    );
    t = idx > 8 ? cut.slice(0, idx + 1) : cut;
  }
  return t;
}

export function filterReply(text: string, safeFallback: string): string {
  if (!text || hasBanned(text)) return safeFallback;
  const shaped = shapeReply(text);
  return hasBanned(shaped) ? safeFallback : shaped;
}
