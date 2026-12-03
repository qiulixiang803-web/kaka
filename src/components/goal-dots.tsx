"use client";
import type { Goal } from "@/lib/types";
import { dayjs, today } from "@/lib/date";

export function weekDays(): string[] {
  const monday = dayjs().subtract((dayjs().day() + 6) % 7, "day");
  return Array.from({ length: 7 }, (_, i) => monday.add(i, "day").format("YYYY-MM-DD"));
}

export function goalDoneToday(g: Goal) {
  return g.checkins.includes(today());
}

export function goalStreak(g: Goal): number {
  let n = 0;
  let d = dayjs();
  if (!g.checkins.includes(d.format("YYYY-MM-DD"))) d = d.subtract(1, "day");
  while (g.checkins.includes(d.format("YYYY-MM-DD"))) {
    n++;
    d = d.subtract(1, "day");
  }
  return n;
}

export function weekCount(g: Goal) {
  const w = weekDays();
  return g.checkins.filter((c) => w.includes(c)).length;
}

export function GoalDots({ goal }: { goal: Goal }) {
  const days = weekDays();
  const t = today();
  return (
    <div className="mt-1 flex gap-1">
      {days.map((d) => {
        const done = goal.checkins.includes(d);
        return <span key={d} className={`size-2 rounded-full ${done ? "bg-matcha" : d === t ? "border border-matcha" : "bg-line"}`} />;
      })}
      {goal.frequency.kind === "weekly" && <span className="ml-1 text-[10px] text-ink2">本周 {weekCount(goal)}/{goal.frequency.times}</span>}
    </div>
  );
}
