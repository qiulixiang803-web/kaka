"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronLeft, ChevronRight, PencilLine, Share2 } from "lucide-react";
import { db } from "@/db";
import { dayjs, daysOfMonth, daysOfWeek, monthKey, today, weekKey } from "@/lib/date";
import { StickerImg, EmptyState } from "@/components/common";
import type { Entry } from "@/lib/types";

const DayView = dynamic(() => import("@/components/journal/day-view"), { ssr: false });

type Mode = "day" | "week" | "month";

export default function JournalPage() {
  const [mode, setMode] = useState<Mode>("day");
  const [cursor, setCursor] = useState(today());

  const key = mode === "day" ? cursor : mode === "week" ? weekKey(cursor) : monthKey(cursor);
  const shift = (n: number) => setCursor(dayjs(cursor).add(n, mode).format("YYYY-MM-DD"));
  const label = mode === "day" ? dayjs(cursor).format("M月D日 ddd") : mode === "week" ? `${dayjs(daysOfWeek(key)[0]).format("M/D")} – ${dayjs(daysOfWeek(key)[6]).format("M/D")}` : dayjs(cursor).format("YYYY年M月");

  return (
    <div className="safe-top px-4 pb-6">
      <header className="flex items-center justify-between pb-2 pt-5">
        <h1 className="font-hand text-2xl">我的手帐</h1>
        <div className="flex rounded-full bg-white p-1 text-sm shadow-sm">
          {(["day", "week", "month"] as Mode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-full px-3 py-1 ${mode === m ? "bg-tomato text-white" : "text-ink2"}`}>
              {{ day: "日", week: "周", month: "月" }[m]}
            </button>
          ))}
        </div>
      </header>
      <div className="mb-3 flex items-center justify-between">
        <button aria-label="上一页" onClick={() => shift(-1)} className="grid size-9 place-items-center rounded-full bg-white"><ChevronLeft className="size-5" /></button>
        <div className="text-sm font-medium">{label}</div>
        <button aria-label="下一页" onClick={() => shift(1)} className="grid size-9 place-items-center rounded-full bg-white"><ChevronRight className="size-5" /></button>
      </div>

      {mode === "day" && <DayPanel date={cursor} />}
      {mode === "week" && <WeekPanel weekK={key} onPickDay={(d) => { setCursor(d); setMode("day"); }} />}
      {mode === "month" && <MonthPanel monthK={key} onPickDay={(d) => { setCursor(d); setMode("day"); }} />}
    </div>
  );
}

function Actions({ k }: { k: string }) {
  return (
    <div className="flex gap-2">
      <Link href={`/journal/${k}/edit`} className="flex h-9 items-center gap-1 rounded-full bg-white px-3 text-sm shadow-sm"><PencilLine className="size-4" />编辑</Link>
      <Link href={`/journal/${k}/export`} className="flex h-9 items-center gap-1 rounded-full bg-tomato px-3 text-sm text-white"><Share2 className="size-4" />导出</Link>
    </div>
  );
}

function DayPanel({ date }: { date: string }) {
  const count = useLiveQuery(() => db().entries.where("date").equals(date).count(), [date]);
  const saved = useLiveQuery(() => db().journalPages.where("periodKey").equals(date).count(), [date]);
  const W = 358;
  return (
    <div>
      <div className="relative mx-auto overflow-hidden rounded-lg shadow-[0_6px_24px_rgba(47,42,38,.12)]" style={{ width: W }}>
        <DayView periodKey={date} width={W} />
        <div className="absolute right-2 top-2">
          <Actions k={date} />
        </div>
        {count === 0 && !saved && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="rounded-3xl bg-white/85 px-5 py-4 text-center text-sm text-ink2">
              这一页还空着，等你来贴第一张
              <div className="mt-2">
                <Link href="/record/new" className="text-tomato">去拍一餐 →</Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function useEntries(days: string[]) {
  return useLiveQuery(() => db().entries.where("date").anyOf(days).toArray(), [days.join()]) ?? [];
}

function keywords(entries: Entry[], before: Set<string>) {
  const days = new Set(entries.map((e) => e.date)).size;
  const names = new Set(entries.flatMap((e) => e.items.map((i) => i.name)));
  const newFoods = [...names].filter((n) => !before.has(n)).length;
  const homemade = entries.filter((e) => e.homemade).length;
  return { days, newFoods, homemade };
}

function usePriorNames(first: string) {
  return useLiveQuery(async () => {
    const prev = await db().entries.where("date").below(first).toArray();
    return new Set(prev.flatMap((e) => e.items.map((i) => i.name)));
  }, [first]) ?? new Set<string>();
}

function WeekPanel({ weekK, onPickDay }: { weekK: string; onPickDay: (d: string) => void }) {
  const days = useMemo(() => daysOfWeek(weekK), [weekK]);
  const entries = useEntries(days);
  const prior = usePriorNames(days[0]);
  const kw = keywords(entries, prior);
  return (
    <div className="space-y-4">
      <div className="card grid grid-cols-3 gap-2 p-4 text-center">
        <KW n={kw.days} label="记录天数" />
        <KW n={kw.newFoods} label="新食物" />
        <KW n={kw.homemade} label="自己做饭" />
      </div>
      <div className="card grid grid-cols-7 gap-1 p-2" style={{ background: "#FFFDF8" }}>
        {days.map((d) => {
          const items = entries.filter((e) => e.date === d).flatMap((e) => e.items);
          return (
            <button key={d} onClick={() => onPickDay(d)} className="flex min-h-64 flex-col items-center gap-1 rounded-xl border border-dashed border-line py-2">
              <span className="text-[11px] text-ink2">{dayjs(d).format("dd")}</span>
              <span className="font-hand text-sm">{dayjs(d).format("D")}</span>
              {items.slice(0, 5).map((it, i) => (
                <div key={it.id} style={{ transform: `rotate(${((i % 3) - 1) * 6}deg)` }}>
                  <StickerImg id={it.stickerId} size={42} fallback={it.emoji} />
                </div>
              ))}
              {items.length > 5 && <span className="text-[10px] text-ink2">+{items.length - 5}</span>}
            </button>
          );
        })}
      </div>
      {entries.length === 0 && <EmptyState text="这一页还空着，等你来贴第一张" />}
      <div className="flex justify-end">
        <Actions k={weekK} />
      </div>
    </div>
  );
}

function MonthPanel({ monthK, onPickDay }: { monthK: string; onPickDay: (d: string) => void }) {
  const days = useMemo(() => daysOfMonth(monthK), [monthK]);
  const entries = useEntries(days);
  const prior = usePriorNames(days[0]);
  const kw = keywords(entries, prior);
  const lead = (dayjs(days[0]).day() + 6) % 7;
  const allItems = entries.sort((a, b) => a.createdAt - b.createdAt).flatMap((e) => e.items);
  return (
    <div className="space-y-4">
      <div className="card p-3">
        <div className="mb-1 grid grid-cols-7 text-center text-[11px] text-ink2">
          {["一", "二", "三", "四", "五", "六", "日"].map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
          {days.map((d) => {
            const first = entries.find((e) => e.date === d)?.items[0];
            return (
              <button key={d} onClick={() => onPickDay(d)} className={`relative flex aspect-square flex-col items-center justify-center rounded-xl ${d === today() ? "ring-2 ring-tomato" : ""} ${first ? "bg-cream" : ""}`}>
                <span className="absolute left-1 top-0.5 text-[9px] text-ink2">{dayjs(d).date()}</span>
                {first && <StickerImg id={first.stickerId} size={30} fallback={first.emoji} />}
              </button>
            );
          })}
        </div>
      </div>
      <div className="card p-4">
        <h3 className="mb-2 font-hand text-lg">本月关键词</h3>
        <div className="grid grid-cols-3 gap-2 text-center">
          <KW n={kw.days} label="记录天数" />
          <KW n={kw.newFoods} label="新食物" />
          <KW n={kw.homemade} label="自己做饭" />
        </div>
      </div>
      {allItems.length ? (
        <div className="card grid grid-cols-5 gap-2 p-3">
          {allItems.map((it) => (
            <div key={it.id} className="flex flex-col items-center">
              <StickerImg id={it.stickerId} size={52} fallback={it.emoji} />
              <span className="w-full truncate text-center text-[10px]">{it.name}</span>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState text="这一页还空着，等你来贴第一张" />
      )}
      <div className="flex justify-end">
        <Actions k={monthK} />
      </div>
    </div>
  );
}

function KW({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <div className="font-hand text-2xl text-tomato">{n}</div>
      <div className="text-xs text-ink2">{label}</div>
    </div>
  );
}
