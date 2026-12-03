"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common";
import { useApp } from "@/store/app";
import { GoalDots, goalDoneToday, goalStreak } from "@/components/goal-dots";
import { Celebrate } from "@/components/celebrate";
import { MILESTONES } from "@/data/goals";
import { today } from "@/lib/date";

export default function Goals() {
  const { goals, toggleGoalCheckin } = useApp();
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const t = today();
  return (
    <div>
      <PageHeader title="小目标" right={<Link href="/goals/edit" className="mr-1 flex items-center gap-1 rounded-full bg-tomato px-3 py-1.5 text-sm text-white"><Plus className="size-4" />新建</Link>} />
      <div className="space-y-3 px-4 pb-8">
        {goals.length === 0 && <EmptyState emoji="🌱" text="还没有小目标，挑一个轻松的开始吧" />}
        {goals.map((g) => {
          const done = goalDoneToday(g);
          const streak = goalStreak(g);
          const active = g.startDate <= t && (!g.endDate || g.endDate >= t);
          const broke = !done && streak === 0 && g.checkins.length > 0;
          return (
            <div key={g.id} className="card flex items-center gap-3 p-4">
              <Link href={`/goals/${g.id}`} className="flex flex-1 items-center gap-3">
                <span className="text-2xl">{g.icon}</span>
                <div className="flex-1">
                  <div className="font-medium">{g.name}</div>
                  <GoalDots goal={g} />
                  <div className="mt-1 text-xs text-ink2">{broke ? "断了也没关系，今天继续就好。" : streak > 0 ? `已连续 ${streak} 天` : active ? "今天开始也很好" : "还没开始"}</div>
                </div>
              </Link>
              <button
                disabled={!active}
                onClick={() => {
                  toggleGoalCheckin(g.id);
                  if (!done) {
                    const s = goalStreak({ ...g, checkins: [...g.checkins, t] });
                    if (MILESTONES.includes(s)) setCelebrate(`「${g.name}」连续 ${s} 天！`);
                  }
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-40 ${done ? "bg-matcha/20 text-matcha" : "bg-tomato text-white"}`}
              >
                {done ? "已打卡" : "打卡"}
              </button>
            </div>
          );
        })}
      </div>
      <Celebrate show={!!celebrate} title={celebrate ?? ""} onDone={() => setCelebrate(null)} />
    </div>
  );
}
