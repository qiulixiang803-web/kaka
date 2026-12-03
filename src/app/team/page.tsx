"use client";
import { useState } from "react";
import Link from "next/link";
import { nanoid } from "nanoid";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Flame, Trophy, Zap, Heart, BellRing, Plus, LogIn, EyeOff } from "lucide-react";
import { useApp, currentTeam } from "@/store/app";
import { Avatar, StickerImg, EmptyState, PrimaryButton } from "@/components/common";
import { memberStats, teamWeekEnergy, themeColor } from "@/lib/team";
import { db } from "@/db";
import { today, dayjs } from "@/lib/date";
import { makeSticker } from "@/lib/sticker";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { Entry } from "@/lib/types";

export default function TeamHome() {
  const team = useApp(currentTeam);
  const { teams, set, updateTeam, nickname } = useApp();
  const [checkinOpen, setCheckinOpen] = useState(false);
  const entries = useLiveQuery(() => db().entries.where("date").equals(today()).toArray(), []) ?? [];

  if (!team)
    return (
      <div className="safe-top px-4 pt-8">
        <h1 className="mb-4 font-hand text-2xl">小队</h1>
        <EmptyState emoji="🫶" text="还没有小队，找几个朋友一起好好吃饭吧" />
        <div className="grid grid-cols-2 gap-3">
          <Link href="/team/create" className="card flex h-20 items-center justify-center gap-1 text-sm"><Plus className="size-4" />创建小队</Link>
          <Link href="/team/join" className="card flex h-20 items-center justify-center gap-1 text-sm"><LogIn className="size-4" />输入口令加入</Link>
        </div>
      </div>
    );

  const me = team.members.find((m) => m.isMe)!;
  const meStats = memberStats(me);
  const color = themeColor(team.theme);
  const tday = today();

  function nudge(id: string, name: string) {
    if (team!.nudges.some((n) => n.date === tday && n.to === id)) return;
    updateTeam(team!.id, (t) => ({ ...t, nudges: [...t.nudges, { date: tday, to: id }] }));
    toast(`已经轻轻提醒了：「${name}今天还没吃饭吗？」`);
  }
  function cheer(memberId: string, name: string) {
    updateTeam(team!.id, (t) => ({
      ...t,
      members: t.members.map((m) => (m.isMe ? { ...m, cheersSent: [...m.cheersSent, { date: tday, to: memberId }] } : m)),
      feed: [{ id: nanoid(), memberId: me.id, text: `给${name}送了一朵小花 🌼`, time: Date.now() }, ...t.feed].slice(0, 30),
    }));
    toast(`给${name}送了一朵小花 🌼`);
  }

  async function doCheckin(e: Entry, hidden: boolean) {
    const item = e.items.find((i) => i.stickerId) ?? e.items[0];
    let stickerName = item?.name ?? "这一餐";
    if (item?.stickerId) {
      const s = await db().stickers.get(item.stickerId);
      if (s) {
        const blob = await makeSticker(s.blob, { badge: team!.badge, outline: 8 });
        await db().stickers.put({ id: nanoid(), blob, name: `${s.name}·打卡`, date: tday, method: s.method, createdAt: Date.now() });
        stickerName = s.name;
      }
    }
    updateTeam(team!.id, (t) => ({
      ...t,
      members: t.members.map((m) => (m.isMe ? { ...m, checkins: m.checkins.includes(tday) ? m.checkins : [...m.checkins, tday] } : m)),
      feed: hidden ? t.feed : [{ id: nanoid(), memberId: me.id, text: `打卡了「${stickerName}」`, time: Date.now() }, ...t.feed].slice(0, 30),
    }));
    setCheckinOpen(false);
    toast(hidden ? "隐身打卡成功，队友只看到你亮了 ✨" : "打卡成功！带队徽的贴纸已放进贴纸抽屉");
  }

  return (
    <div className="safe-top px-4 pb-6">
      <header className="flex items-center gap-3 pb-3 pt-5">
        <div className="grid size-12 place-items-center rounded-2xl text-2xl" style={{ background: `${color}33` }}>{team.badge}</div>
        <div className="flex-1">
          <div className="text-lg font-semibold">{team.name}</div>
          <div className="text-xs text-ink2">{team.members.length} 人 · 口令 {team.code}</div>
        </div>
        {teams.length > 1 && (
          <select aria-label="切换小队" value={team.id} onChange={(e) => set({ currentTeamId: e.target.value })} className="rounded-full border border-line bg-white px-2 py-1 text-xs">
            {teams.map((t) => <option key={t.id} value={t.id}>{t.badge} {t.name}</option>)}
          </select>
        )}
      </header>

      <section className="card mb-4 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">今日打卡</h2>
          <span className="text-xs text-ink2">{team.members.filter((m) => memberStats(m).checkedToday).length}/{team.members.length} 亮了</span>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {team.members.map((m) => {
            const st = memberStats(m);
            const nudged = team.nudges.some((n) => n.date === tday && n.to === m.id);
            return (
              <div key={m.id} className="flex flex-col items-center gap-1">
                <Link href={m.isMe ? "/settings" : `/team/member/${m.id}`}><Avatar i={m.avatar} size={52} dim={!st.checkedToday} /></Link>
                <span className="w-full truncate text-center text-xs">{m.isMe ? nickname || "我" : m.name}</span>
                {!m.isMe && !st.checkedToday && (
                  <button disabled={nudged} onClick={() => nudge(m.id, m.name)} className="flex items-center gap-0.5 text-[10px] text-tomato disabled:text-ink2">
                    <BellRing className="size-3" />{nudged ? "催过了" : "催一下"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <PrimaryButton className="mt-4 w-full" disabled={meStats.checkedToday} onClick={() => setCheckinOpen(true)}>
          {meStats.checkedToday ? "今天已打卡 ✓" : "打卡"}
        </PrimaryButton>
      </section>

      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat icon={<Flame className="size-4 text-tomato" />} n={meStats.streak} label="我的连续天数" />
        <Stat icon={<Zap className="size-4 text-butter" />} n={teamWeekEnergy(team)} label="小队本周能量" />
        <Link href="/team/leaderboard" className="card flex flex-col items-center justify-center gap-1 p-3">
          <Trophy className="size-5 text-taro" />
          <span className="text-xs">排行榜</span>
        </Link>
      </div>

      <section className="card p-4">
        <h2 className="mb-2 font-semibold">队友动态</h2>
        <ul className="space-y-3">
          {team.feed.map((f) => {
            const m = team.members.find((x) => x.id === f.memberId);
            if (!m) return null;
            return (
              <li key={f.id} className="flex items-center gap-3">
                <Avatar i={m.avatar} size={36} />
                <div className="flex-1 text-sm">
                  <span className="font-medium">{m.isMe ? "我" : m.name}</span> {f.text}
                  <div className="text-[11px] text-ink2">{dayjs(f.time).format("M/D HH:mm")}</div>
                </div>
                {!m.isMe && (
                  <button aria-label="鼓励" onClick={() => cheer(m.id, m.name)} className="rounded-full bg-cream p-2 text-tomato"><Heart className="size-4" /></button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link href="/team/create" className="flex h-11 items-center justify-center gap-1 rounded-full border border-line bg-white text-sm"><Plus className="size-4" />创建小队</Link>
        <Link href="/team/join" className="flex h-11 items-center justify-center gap-1 rounded-full border border-line bg-white text-sm"><LogIn className="size-4" />加入小队</Link>
      </div>

      <Sheet open={checkinOpen} onOpenChange={setCheckinOpen}>
        <SheetContent side="bottom" className="mx-auto max-w-[390px] rounded-t-3xl pb-[calc(16px+env(safe-area-inset-bottom))]">
          <SheetHeader><SheetTitle>选一条今天的记录来打卡</SheetTitle></SheetHeader>
          <CheckinPicker entries={entries} onPick={doCheckin} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

function CheckinPicker({ entries, onPick }: { entries: Entry[]; onPick: (e: Entry, hidden: boolean) => void }) {
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!entries.length) return <div className="px-4"><EmptyState text="今天还没有记录，先去记一餐吧" action={<Link href="/record/new" className="text-tomato">去记录 →</Link>} /></div>;
  return (
    <div className="space-y-3 px-4">
      {entries.map((e) => (
        <button key={e.id} disabled={busy} onClick={async () => { setBusy(true); await onPick(e, hidden); setBusy(false); }} className="flex w-full items-center gap-3 rounded-2xl border border-line p-2 text-left">
          <StickerImg id={e.items[0]?.stickerId} size={48} fallback={e.items[0]?.emoji ?? "✏️"} />
          <div className="flex-1 text-sm">{e.items.map((i) => i.name).join("、") || "记了一笔"}<div className="text-xs text-ink2">{e.time}</div></div>
        </button>
      ))}
      <label className="flex items-center gap-2 text-sm text-ink2">
        <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} className="accent-tomato" />
        <EyeOff className="size-4" /> 隐身打卡（不发动态，只点亮头像）
      </label>
    </div>
  );
}

function Stat({ icon, n, label }: { icon: React.ReactNode; n: number; label: string }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-0.5 p-3">
      {icon}
      <span className="font-hand text-xl">{n}</span>
      <span className="text-[10px] text-ink2">{label}</span>
    </div>
  );
}
