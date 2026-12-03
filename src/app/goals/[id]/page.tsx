"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader, EmptyState } from "@/components/common";
import { useApp } from "@/store/app";
import { goalStreak, weekCount } from "@/components/goal-dots";
import { dayjs } from "@/lib/date";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function GoalDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { goals, removeGoal, toggleGoalCheckin } = useApp();
  const [confirm, setConfirm] = useState(false);
  const g = goals.find((x) => x.id === id);
  if (!g) return <div><PageHeader title="目标" /><EmptyState text="没找到这个目标" /></div>;
  const days = Array.from({ length: 28 }, (_, i) => dayjs().subtract(27 - i, "day").format("YYYY-MM-DD"));
  return (
    <div>
      <PageHeader title={g.name} right={<Link href={`/goals/edit?id=${g.id}`} className="mr-2 text-sm text-tomato">编辑</Link>} />
      <div className="space-y-4 px-4 pb-8">
        <div className="card flex items-center gap-4 p-5">
          <span className="text-4xl">{g.icon}</span>
          <div>
            <div className="text-sm text-ink2">{g.frequency.kind === "daily" ? "每天" : `每周 ${g.frequency.times} 次`} · {g.startDate}{g.endDate ? ` 至 ${g.endDate}` : " 起"}</div>
            <div className="mt-1 font-hand text-xl">已连续 {goalStreak(g)} 天 · 本周 {weekCount(g)} 次 · 累计 {g.checkins.length} 次</div>
          </div>
        </div>
        <div className="card p-4">
          <div className="mb-2 text-sm font-semibold">最近 4 周（点一下可补打/取消）</div>
          <div className="grid grid-cols-7 gap-2">
            {days.map((d) => (
              <button key={d} disabled={d < g.startDate} onClick={() => toggleGoalCheckin(g.id, d)} className={`grid aspect-square place-items-center rounded-xl text-xs disabled:opacity-30 ${g.checkins.includes(d) ? "bg-matcha/40" : "bg-cream text-ink2"}`}>{dayjs(d).date()}</button>
            ))}
          </div>
        </div>
        <button onClick={() => setConfirm(true)} className="h-11 w-full rounded-full border border-line bg-white text-sm text-ink2">删除这个目标</button>
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="max-w-[340px] rounded-3xl">
          <DialogHeader><DialogTitle>删除「{g.name}」？</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            <button onClick={() => { removeGoal(g.id); router.replace("/goals"); }} className="h-11 rounded-full bg-tomato text-sm text-white">删除</button>
            <button onClick={() => setConfirm(false)} className="h-10 text-sm text-ink2">先留着</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
