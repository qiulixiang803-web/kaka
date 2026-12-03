"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, MessageCircle, ChevronRight, Scale } from "lucide-react";
import { db } from "@/db";
import { useApp, type Weather } from "@/store/app";
import { useRecord } from "@/store/record";
import { dayjs, MEAL_LABEL, today, dayPart } from "@/lib/date";
import type { Entry, Meal } from "@/lib/types";
import { StickerImg, MOODS, Avatar } from "@/components/common";
import { PERSONAS } from "@/data/personas";
import { GoalDots, goalDoneToday } from "@/components/goal-dots";
import { deleteEntry } from "@/lib/journal";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";

const WEATHERS: { id: Weather; emoji: string }[] = [
  { id: "sunny", emoji: "☀️" },
  { id: "cloudy", emoji: "⛅" },
  { id: "rainy", emoji: "🌧️" },
  { id: "snowy", emoji: "❄️" },
  { id: "windy", emoji: "🍃" },
];

const GREET: Record<string, Record<string, string>> = {
  nuomi: { morning: "早呀！今天也要好好吃早饭！", noon: "午饭吃了没！别饿着！", evening: "晚饭想好吃啥了吗！", night: "夜深啦，饿了就吃点热的！" },
  ayan: { morning: "起了？早饭别又跳过。", noon: "中午了，记得吃饭。", evening: "下班了吧，晚饭安排上。", night: "还不睡，行吧，别饿着。" },
  shenxu: { morning: "早上好，慢慢开始这一天。", noon: "中午了，停下来吃顿饭吧。", evening: "晚上好，今天辛苦了。", night: "夜深了，照顾好自己。" },
};

export default function Today() {
  const router = useRouter();
  const { nickname, avatar, persona, weather, set, goals, toggleGoalCheckin, settings, weights } = useApp();
  const startDraft = useRecord((s) => s.start);
  const date = today();
  const entries = useLiveQuery(() => db().entries.where("date").equals(date).sortBy("time"), [date]);
  const [open, setOpen] = useState<Entry | null>(null);
  const [confirmDel, setConfirmDel] = useState<Entry | null>(null);
  const p = PERSONAS[persona];
  const todayWeather = weather?.date === date ? weather.value : null;

  const groups = useMemo(() => {
    const g: Record<Meal, Entry[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
    (entries ?? []).forEach((e) => g[e.meal].push(e));
    return g;
  }, [entries]);
  const stickerCount = (entries ?? []).reduce((n, e) => n + e.items.filter((i) => i.stickerId).length, 0);
  const todayGoals = goals.filter((g) => g.startDate <= date && (!g.endDate || g.endDate >= date)).slice(0, 3);
  const lastWeight = weights[weights.length - 1];

  function edit(e: Entry) {
    startDraft({
      entryId: e.id,
      recognized: true,
      items: e.items.map((i) => ({ ...i })),
      meal: e.meal,
      time: e.time,
      date: e.date,
      mood: e.mood,
      company: e.company,
      place: e.place,
      homemade: e.homemade,
      note: e.note,
    });
    router.push("/record/confirm");
  }

  return (
    <div className="safe-top px-4 pb-2">
      <header className="flex items-center gap-3 pb-3 pt-5">
        <Avatar i={avatar} size={44} />
        <div className="flex-1">
          <div className="text-xs text-ink2">{dayjs().format("M月D日 dddd")}</div>
          <div className="text-lg font-semibold">{nickname ? `${nickname}，` : ""}今天也好好吃饭</div>
        </div>
      </header>

      <div className="mb-3 flex items-center gap-1.5">
        <span className="text-xs text-ink2">今天天气</span>
        {WEATHERS.map((w) => (
          <button key={w.id} aria-label={w.id} onClick={() => set({ weather: { date, value: w.id } })} className={`grid size-8 place-items-center rounded-full text-base transition ${todayWeather === w.id ? "bg-white shadow ring-2 ring-butter" : "opacity-50"}`}>
            {w.emoji}
          </button>
        ))}
      </div>

      <Link href="/buddy" className="card mb-4 flex items-center gap-3 p-3.5">
        <div className="grid size-11 shrink-0 place-items-center rounded-full text-2xl" style={{ background: p.color }}>
          {p.emoji}
        </div>
        <div className="flex-1">
          <div className="text-xs text-ink2">{p.name}</div>
          <div className="text-[15px]">{GREET[persona][dayPart()]}</div>
        </div>
        <ChevronRight className="size-5 text-ink2" />
      </Link>

      <AnimatePresence>
        {stickerCount > 0 && (
          <motion.div key={stickerCount} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-3 inline-flex items-center gap-1 rounded-full bg-butter/50 px-3 py-1 font-hand text-[15px]">
            ✨ 今日已贴 {stickerCount} 张
          </motion.div>
        )}
      </AnimatePresence>

      {todayGoals.length > 0 && (
        <section className="card mb-4 p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">今日小目标</h2>
            <Link href="/goals" className="text-xs text-ink2">全部</Link>
          </div>
          <ul className="space-y-2">
            {todayGoals.map((g) => {
              const done = goalDoneToday(g);
              return (
                <li key={g.id} className="flex items-center gap-3">
                  <span className="text-xl">{g.icon}</span>
                  <div className="flex-1">
                    <div className="text-sm">{g.name}</div>
                    <GoalDots goal={g} />
                  </div>
                  <button
                    onClick={() => {
                      toggleGoalCheckin(g.id);
                      if (!done) toast(`「${g.name}」打卡啦 ✨`);
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium ${done ? "bg-matcha/20 text-matcha" : "bg-tomato text-white"}`}
                  >
                    {done ? "已打卡" : "打卡"}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        {(Object.keys(MEAL_LABEL) as Meal[]).map((m) => (
          <div key={m}>
            <div className="mb-1.5 px-1 text-sm font-semibold text-ink2">{MEAL_LABEL[m]}</div>
            {groups[m].length === 0 ? (
              <Link href="/record/new" className="flex h-16 items-center justify-center rounded-3xl border-2 border-dashed border-line text-sm text-ink2">
                {MEAL_LABEL[m]}还没记
              </Link>
            ) : (
              <div className="space-y-2">
                {groups[m].map((e) => (
                  <button key={e.id} onClick={() => setOpen(e)} className="card flex w-full items-center gap-3 p-3 text-left">
                    <div className="flex -space-x-4">
                      {e.items.slice(0, 3).map((it) => (
                        <StickerImg key={it.id} id={it.stickerId} size={52} fallback={it.emoji} />
                      ))}
                      {e.items.length === 0 && <div className="grid size-[52px] place-items-center text-2xl">✏️</div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{e.items.map((i) => i.name).join("、") || e.note || "记了一笔"}</div>
                      <div className="text-xs text-ink2">
                        {e.time} {e.mood && MOODS.find((x) => x.id === e.mood)?.emoji} {e.note && e.items.length > 0 ? `· ${e.note}` : ""}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>

      {settings.weightEnabled && (
        <Link href="/weight" className="card mt-4 flex items-center gap-3 p-4">
          <Scale className="size-5 text-taro" />
          <div className="flex-1 text-sm">体重记录 <span className="text-ink2">· 仅自己可见</span></div>
          <span className="text-sm text-ink2">{lastWeight ? dayjs(lastWeight.date).format("M/D") + " 记过" : "去记一下"}</span>
          <ChevronRight className="size-4 text-ink2" />
        </Link>
      )}

      <div className="pointer-events-none sticky bottom-3 mt-16 flex justify-end gap-2">
        <Link href="/buddy" className="pointer-events-auto flex h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm shadow-lg">
          <MessageCircle className="size-4" /> 和{p.name}说一句
        </Link>
        <Link href="/record/new" aria-label="拍照记录" className="pointer-events-auto grid size-11 place-items-center rounded-full bg-tomato text-white shadow-lg">
          <Camera className="size-5" />
        </Link>
      </div>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent side="bottom" className="mx-auto max-w-[390px] rounded-t-3xl pb-[calc(16px+env(safe-area-inset-bottom))]">
          <SheetHeader>
            <SheetTitle>{open && `${MEAL_LABEL[open.meal]} · ${open.time}`}</SheetTitle>
          </SheetHeader>
          {open && (
            <div className="space-y-3 px-4">
              <div className="flex flex-wrap gap-3">
                {open.items.map((it) => (
                  <div key={it.id} className="flex flex-col items-center">
                    <StickerImg id={it.stickerId} size={72} fallback={it.emoji} />
                    <span className="font-hand">{it.name}</span>
                  </div>
                ))}
              </div>
              {open.note && <p className="rounded-2xl bg-cream p-3 text-sm">{open.note}</p>}
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => { const e = open; setOpen(null); edit(e); }} className="h-11 rounded-full bg-tomato text-sm font-medium text-white">编辑</button>
                <button onClick={() => { setConfirmDel(open); setOpen(null); }} className="h-11 rounded-full border border-line text-sm">删除</button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={!!confirmDel} onOpenChange={(o) => !o && setConfirmDel(null)}>
        <DialogContent className="max-w-[340px] rounded-3xl">
          <DialogHeader>
            <DialogTitle>删掉这条记录？</DialogTitle>
            <DialogDescription>手帐上对应的贴纸要不要一起拿掉？</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <button className="h-11 rounded-full bg-tomato text-sm font-medium text-white" onClick={async () => { await deleteEntry(confirmDel!.id, true); setConfirmDel(null); toast("删好了"); }}>删记录，也拿掉贴纸</button>
            <button className="h-11 rounded-full border border-line text-sm" onClick={async () => { await deleteEntry(confirmDel!.id, false); setConfirmDel(null); toast("删好了，贴纸还留在手帐上"); }}>只删记录，贴纸留着</button>
            <button className="h-10 text-sm text-ink2" onClick={() => setConfirmDel(null)}>先不删</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
