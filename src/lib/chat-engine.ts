import { DANGER_REPLY, PERSONAS, TEMPLATES, TIME_PHRASES, type DayPart, type Intent } from "@/data/personas";
import { MEMES } from "@/data/art";
import { isSafetyMessage } from "@/data/safety";
import { FOODS } from "@/data/foods";
import { filterReply } from "./filters";
import type { Entry, Meal, PersonaId } from "./types";

const pick = <T,>(arr: T[], rnd = Math.random) => arr[Math.floor(rnd() * arr.length)];

export function dayPartOf(h: number): DayPart {
  if (h >= 5 && h < 11) return "morning";
  if (h >= 11 && h < 17) return "noon";
  if (h >= 17 && h < 23) return "evening";
  return "night";
}

export function detectIntent(text: string): Intent {
  if (isSafetyMessage(text)) return "danger";
  if (/(吃了|喝了|刚吃|午饭是|晚饭是|早饭是|早餐是|午餐是|晚餐是|帮我记)/.test(text)) return "record";
  if (/(累|困|烦|难过|崩溃|压力|好丧|不开心|emo)/.test(text)) return "tired";
  if (/(夸|表扬|鼓励我)/.test(text)) return "praise";
  if (/(这周|本周|一周|周报)/.test(text)) return "weekly";
  return "chat";
}

/** 从「我中午吃了牛肉面和可乐」中抽出食物 */
export function extractFoods(text: string): string[] {
  const found = FOODS.filter((f) => text.includes(f.name)).map((f) => f.name);
  // 去掉被更长名字包含的（如「米饭」与「黄焖鸡米饭」）
  const uniq = found.filter((n) => !found.some((m) => m !== n && m.includes(n)));
  if (uniq.length) return uniq.slice(0, 6);
  const m = text.match(/(?:吃了|喝了|吃的是|是)\s*([一-龥A-Za-z、和跟+，, ]{1,30})/);
  if (!m) return [];
  return m[1]
    .split(/[、和跟+，, ]+/)
    .map((s) => s.replace(/(一碗|一份|一杯|一个|一点|点|个|碗|份|杯|啊|呀|呢|了)$/g, "").trim())
    .filter((s) => s.length >= 1 && s.length <= 8)
    .slice(0, 6);
}

export function mealFromText(text: string, fallback: Meal): Meal {
  if (/早(上|饭|餐)/.test(text)) return "breakfast";
  if (/中午|午饭|午餐/.test(text)) return "lunch";
  if (/晚(上|饭|餐)/.test(text)) return "dinner";
  if (/夜宵|下午茶|零食|加餐/.test(text)) return "snack";
  return fallback;
}

export function ruleReply(persona: PersonaId, intent: Exclude<Intent, "danger">, opts: { food?: string; hour?: number } = {}): string {
  const part = dayPartOf(opts.hour ?? new Date().getHours());
  const tpl = pick(TEMPLATES[persona][intent]);
  const t = pick(TIME_PHRASES[persona][part]);
  const out = tpl.replace("{t}", t).replace("{f}", opts.food ?? "这一顿");
  return filterReply(out, PERSONAS[persona].safe);
}

export function dangerReply(persona: PersonaId): string {
  return pick(DANGER_REPLY[persona]);
}

export function memeFor(persona: PersonaId, intent: Intent): string | undefined {
  if (intent === "danger") return undefined;
  return Math.random() < 0.5 ? pick(MEMES[persona]).id : undefined;
}

export function recordReply(persona: PersonaId, e: Entry): string {
  const food = e.items[0]?.name;
  const hour = Number(e.time.slice(0, 2));
  return ruleReply(persona, "record", { food, hour });
}
