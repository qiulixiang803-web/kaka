import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek";
import "dayjs/locale/zh-cn";
import type { Meal } from "./types";

dayjs.extend(isoWeek);
dayjs.locale("zh-cn");

export { dayjs };

export const today = () => dayjs().format("YYYY-MM-DD");
export const nowTime = () => dayjs().format("HH:mm");
export const weekKey = (d: string | dayjs.Dayjs = dayjs()) => {
  const x = dayjs(d);
  return `${x.isoWeekYear()}-W${String(x.isoWeek()).padStart(2, "0")}`;
};
export const monthKey = (d: string | dayjs.Dayjs = dayjs()) => dayjs(d).format("YYYY-MM");

export function periodTypeOf(key: string): "day" | "week" | "month" {
  if (/^\d{4}-W\d{2}$/.test(key)) return "week";
  if (/^\d{4}-\d{2}$/.test(key)) return "month";
  return "day";
}

/** 周 key → 该周 7 天（周一到周日） */
export function daysOfWeek(key: string): string[] {
  const [y, w] = key.split("-W").map(Number);
  // ISO 周：1 月 4 日所在的周为第 1 周
  const jan4 = dayjs(`${y}-01-04`);
  const monday = jan4.subtract((jan4.day() + 6) % 7, "day").add(w - 1, "week");
  return Array.from({ length: 7 }, (_, i) => monday.add(i, "day").format("YYYY-MM-DD"));
}

export function daysOfMonth(key: string): string[] {
  const m = dayjs(`${key}-01`);
  return Array.from({ length: m.daysInMonth() }, (_, i) => m.add(i, "day").format("YYYY-MM-DD"));
}

export function mealByTime(time = nowTime()): Meal {
  const h = Number(time.slice(0, 2));
  if (h >= 5 && h < 10) return "breakfast";
  if (h >= 10 && h < 15) return "lunch";
  if (h >= 17 && h < 21) return "dinner";
  return "snack";
}

export const MEAL_LABEL: Record<Meal, string> = {
  breakfast: "早餐",
  lunch: "午餐",
  dinner: "晚餐",
  snack: "加餐",
};

export function dayPart(h = dayjs().hour()): "morning" | "noon" | "evening" | "night" {
  if (h >= 5 && h < 11) return "morning";
  if (h >= 11 && h < 17) return "noon";
  if (h >= 17 && h < 23) return "evening";
  return "night";
}
