"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import { PageHeader, PrimaryButton, Chip } from "@/components/common";
import { useApp } from "@/store/app";
import { GOAL_ICONS, GOAL_TEMPLATES } from "@/data/goals";
import { today } from "@/lib/date";
import type { Goal } from "@/lib/types";

function Editor() {
  const router = useRouter();
  const id = useSearchParams().get("id");
  const { goals, upsertGoal } = useApp();
  const existing = goals.find((g) => g.id === id);
  const [name, setName] = useState(existing?.name ?? "");
  const [icon, setIcon] = useState(existing?.icon ?? GOAL_ICONS[0]);
  const [kind, setKind] = useState<"daily" | "weekly">(existing?.frequency.kind ?? "daily");
  const [times, setTimes] = useState(existing?.frequency.kind === "weekly" ? existing.frequency.times : 3);
  const [start, setStart] = useState(existing?.startDate ?? today());
  const [end, setEnd] = useState(existing?.endDate ?? "");
  const [visibility, setVisibility] = useState<Goal["visibility"]>(existing?.visibility ?? "private");

  function save() {
    upsertGoal({
      id: existing?.id ?? nanoid(),
      name: name.trim().slice(0, 16),
      icon,
      frequency: kind === "daily" ? { kind } : { kind, times },
      startDate: start,
      endDate: end || undefined,
      visibility,
      checkins: existing?.checkins ?? [],
      createdAt: existing?.createdAt ?? Date.now(),
    });
    toast(existing ? "改好了" : "新目标加上啦");
    router.push("/goals");
  }

  return (
    <div>
      <PageHeader title={existing ? "编辑目标" : "新建目标"} />
      <div className="space-y-5 px-5 pb-10">
        {!existing && (
          <div>
            <div className="mb-2 text-sm text-ink2">从模板选</div>
            <div className="flex flex-wrap gap-2">
              {GOAL_TEMPLATES.map((t) => (
                <Chip key={t.name} active={name === t.name} onClick={() => { setName(t.name); setIcon(t.icon); setKind(t.frequency.kind); if (t.frequency.kind === "weekly") setTimes(t.frequency.times); }}>
                  {t.icon} {t.name}
                </Chip>
              ))}
            </div>
          </div>
        )}
        <Row label="名称"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} placeholder="想养成的小习惯" className="h-11 w-full rounded-2xl border border-line bg-white px-4 outline-none focus:border-tomato" /></Row>
        <Row label="图标">
          <div className="flex flex-wrap gap-2">
            {GOAL_ICONS.map((i) => <button key={i} onClick={() => setIcon(i)} className={`grid size-10 place-items-center rounded-xl bg-white text-xl ${icon === i ? "ring-2 ring-tomato" : ""}`}>{i}</button>)}
          </div>
        </Row>
        <Row label="频率">
          <div className="flex items-center gap-2">
            <Chip active={kind === "daily"} onClick={() => setKind("daily")}>每天</Chip>
            <Chip active={kind === "weekly"} onClick={() => setKind("weekly")}>每周</Chip>
            {kind === "weekly" && (
              <select value={times} onChange={(e) => setTimes(Number(e.target.value))} className="rounded-full border border-line bg-white px-2 py-1.5 text-sm">
                {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} 次</option>)}
              </select>
            )}
          </div>
        </Row>
        <Row label="开始">
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="h-11 rounded-2xl border border-line bg-white px-3" />
        </Row>
        <Row label="结束（可不填）">
          <input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className="h-11 rounded-2xl border border-line bg-white px-3" />
        </Row>
        <Row label="谁能看到">
          <div className="flex gap-2">
            <Chip active={visibility === "private"} onClick={() => setVisibility("private")}>只有我</Chip>
            <Chip active={visibility === "team"} onClick={() => setVisibility("team")}>小队可见</Chip>
          </div>
        </Row>
        <PrimaryButton className="w-full" disabled={!name.trim() || (!!end && end < start)} onClick={save}>保存</PrimaryButton>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-2"><div className="text-sm text-ink2">{label}</div>{children}</div>;
}

export default function Page() {
  return <Suspense><Editor /></Suspense>;
}
