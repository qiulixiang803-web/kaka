"use client";
import type { Team, TeamMember } from "./types";
import { calcEnergy, calcStreak } from "./energy";
import { weekDays } from "@/components/goal-dots";
import { today } from "./date";

export function memberStats(m: TeamMember, myStickersThisWeek?: number) {
  const week = weekDays();
  const checkinDays = m.checkins.filter((d) => week.includes(d));
  const cheers = m.cheersSent.filter((c) => week.includes(c.date)).length;
  return {
    energy: calcEnergy({ checkinDays, cheersSent: cheers, weeklyTaskDone: m.weeklyTaskDone, newFoods: m.newFoods }),
    streak: calcStreak(m.checkins, today()),
    stickers: m.isMe && myStickersThisWeek !== undefined ? myStickersThisWeek : m.stickersThisWeek,
    cheers,
    checkedToday: m.checkins.includes(today()),
  };
}

export function teamWeekEnergy(t: Team) {
  return t.members.reduce((s, m) => s + memberStats(m).energy, 0);
}

export function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export const TEAM_BADGES = ["🍚", "🥟", "🍜", "🍙", "🧋", "🍓", "🥗", "🍰"];
export const TEAM_THEMES: { id: string; name: string; color: string }[] = [
  { id: "tomato", name: "番茄", color: "#F2705B" },
  { id: "matcha", name: "抹茶", color: "#8FBF9F" },
  { id: "butter", name: "黄油", color: "#FFD37E" },
  { id: "taro", name: "芋泥", color: "#B9A7E0" },
];
export const themeColor = (id: string) => TEAM_THEMES.find((t) => t.id === id)?.color ?? "#F2705B";
