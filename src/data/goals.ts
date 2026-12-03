import type { GoalFrequency } from "@/lib/types";

export const GOAL_TEMPLATES: { name: string; icon: string; frequency: GoalFrequency }[] = [
  { name: "每天记录", icon: "📒", frequency: { kind: "daily" } },
  { name: "每天吃早餐", icon: "🍳", frequency: { kind: "daily" } },
  { name: "每周 3 次自己做饭", icon: "🧑‍🍳", frequency: { kind: "weekly", times: 3 } },
  { name: "每天一份蔬果", icon: "🥦", frequency: { kind: "daily" } },
  { name: "每天 8 杯水", icon: "💧", frequency: { kind: "daily" } },
  { name: "23:30 前睡", icon: "🌙", frequency: { kind: "daily" } },
  { name: "每周尝试 1 种新食物", icon: "✨", frequency: { kind: "weekly", times: 1 } },
  { name: "每周 2 次散步", icon: "🚶", frequency: { kind: "weekly", times: 2 } },
];

export const GOAL_ICONS = ["📒", "🍳", "🧑‍🍳", "🥦", "💧", "🌙", "✨", "🚶", "🍎", "🧘", "📚", "🌞"];
export const MILESTONES = [7, 21, 66];
