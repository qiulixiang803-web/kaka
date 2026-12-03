import type { JournalBackground, JournalElement, JournalFrame } from "@/lib/types";

type TplEl = Omit<JournalElement, "id" | "zIndex">;
export type Template = { id: string; name: string; emoji: string; background: JournalBackground; frame: JournalFrame; elements: TplEl[] };

// 模板 = 背景 + 边框 + 装饰元素；应用时不删除已有贴纸
export const TEMPLATES: Template[] = [
  {
    id: "picnic",
    name: "野餐日",
    emoji: "🧺",
    background: { type: "paper", value: "grid" },
    frame: "stitch",
    elements: [
      { type: "tape", x: 200, y: 70, scale: 0.8, rotation: -8, tapeStyle: "matcha-dot" },
      { type: "deco", x: 940, y: 220, scale: 0.9, rotation: 10, decoId: "sun" },
      { type: "deco", x: 140, y: 1780, scale: 0.7, rotation: -10, decoId: "leaf" },
      { type: "deco", x: 960, y: 1760, scale: 0.6, rotation: 0, decoId: "flower" },
    ],
  },
  {
    id: "night",
    name: "深夜食堂",
    emoji: "🌙",
    background: { type: "paper", value: "kraft" },
    frame: "tape-corner",
    elements: [
      { type: "deco", x: 930, y: 230, scale: 0.9, rotation: -6, decoId: "moon" },
      { type: "deco", x: 820, y: 330, scale: 0.4, rotation: 0, decoId: "star" },
      { type: "deco", x: 160, y: 1760, scale: 0.7, rotation: 8, decoId: "cup" },
      { type: "note", x: 830, y: 1650, scale: 0.8, rotation: 4, noteColor: "#FFF1A8", text: "今天也辛苦了" },
    ],
  },
  {
    id: "sweet",
    name: "甜甜的一天",
    emoji: "🍓",
    background: { type: "color", value: "#FDE8E4" },
    frame: "polaroid",
    elements: [
      { type: "tape", x: 540, y: 60, scale: 0.9, rotation: 2, tapeStyle: "heart" },
      { type: "deco", x: 150, y: 1630, scale: 0.6, rotation: -12, decoId: "heart" },
      { type: "deco", x: 940, y: 1640, scale: 0.6, rotation: 12, decoId: "sparkle" },
      { type: "deco", x: 900, y: 260, scale: 0.7, rotation: 6, decoId: "yum" },
    ],
  },
];
