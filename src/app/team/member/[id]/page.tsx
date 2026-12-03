"use client";
import { use } from "react";
import { PageHeader, Avatar, EmptyState } from "@/components/common";
import { useApp, currentTeam } from "@/store/app";
import { memberStats } from "@/lib/team";
import { dayjs } from "@/lib/date";

export default function Member({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const team = useApp(currentTeam);
  const m = team?.members.find((x) => x.id === id);
  if (!team || !m) return <div><PageHeader title="队友" /><EmptyState text="没找到这位队友" /></div>;
  const s = memberStats(m);
  const days = Array.from({ length: 14 }, (_, i) => dayjs().subtract(13 - i, "day").format("YYYY-MM-DD"));
  return (
    <div>
      <PageHeader title={m.name} />
      <div className="space-y-4 px-4 pb-8 pt-2">
        <div className="card flex flex-col items-center gap-2 p-6">
          <Avatar i={m.avatar} size={84} />
          <div className="text-lg font-semibold">{m.name}</div>
          <div className="text-xs text-ink2">{team.badge} {team.name}</div>
        </div>
        <div className="card grid grid-cols-3 p-4 text-center">
          <div><div className="font-hand text-2xl">{s.streak}</div><div className="text-xs text-ink2">连续天数</div></div>
          <div><div className="font-hand text-2xl">{s.stickers}</div><div className="text-xs text-ink2">本周贴纸</div></div>
          <div><div className="font-hand text-2xl">{s.cheers}</div><div className="text-xs text-ink2">送出鼓励</div></div>
        </div>
        <div className="card p-4">
          <div className="mb-2 text-sm font-semibold">近两周打卡</div>
          <div className="grid grid-cols-7 gap-2">
            {days.map((d) => (
              <div key={d} className={`grid aspect-square place-items-center rounded-xl text-[11px] ${m.checkins.includes(d) ? "bg-matcha/30" : "bg-cream text-ink2"}`}>{dayjs(d).date()}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
