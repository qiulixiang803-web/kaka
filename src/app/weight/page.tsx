"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Delete, Lock, Trash2 } from "lucide-react";
import { PageHeader, Chip, PrimaryButton, EmptyState } from "@/components/common";
import { useApp } from "@/store/app";
import { dayjs, today } from "@/lib/date";
import type { WeightRecord, WeightStatus } from "@/lib/types";

const STATUS: { id: WeightStatus; label: string }[] = [
  { id: "normal", label: "正常" },
  { id: "puffy", label: "水肿" },
  { id: "badsleep", label: "没睡好" },
  { id: "period", label: "生理期" },
];

export default function Weight() {
  const { weights, addWeight, removeWeight, settings } = useApp();
  const [val, setVal] = useState("");
  const [date, setDate] = useState(today());
  const [status, setStatus] = useState<WeightStatus>("normal");

  if (!settings.weightEnabled)
    return (
      <div>
        <PageHeader title="体重" />
        <EmptyState emoji="🙈" text="体重模块已经关掉了" action={<Link href="/settings" className="text-sm text-tomato">去设置里打开</Link>} />
      </div>
    );

  const press = (k: string) => {
    if (k === "del") return setVal((v) => v.slice(0, -1));
    if (k === "." && (val.includes(".") || !val)) return;
    if (val.includes(".") && val.split(".")[1].length >= 1) return;
    if (!val.includes(".") && val.replace(".", "").length >= 3 && k !== ".") return;
    setVal((v) => v + k);
  };
  const num = Number(val);
  const valid = val && num >= 20 && num <= 300;

  return (
    <div>
      <PageHeader title="体重" />
      <div className="space-y-4 px-4 pb-8">
        <div className="flex items-center gap-1.5 text-xs text-ink2"><Lock className="size-3.5" />只有你自己能看到，不会进入小队和任何榜单</div>
        <Curve data={weights.slice(-7)} />
        <div className="card space-y-3 p-4">
          <div className="text-center font-hand text-4xl">{val || "--.-"}<span className="ml-1 text-base text-ink2">kg</span></div>
          <div className="flex items-center justify-center gap-2">
            <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className="rounded-full border border-line px-3 py-1 text-sm" />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {STATUS.map((s) => <Chip key={s.id} active={status === s.id} onClick={() => setStatus(s.id)}>{s.label}</Chip>)}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "del"].map((k) => (
              <button key={k} onClick={() => press(k)} className="grid h-12 place-items-center rounded-2xl bg-cream text-lg active:bg-line">
                {k === "del" ? <Delete className="size-5" /> : k}
              </button>
            ))}
          </div>
          <PrimaryButton
            className="w-full"
            disabled={!valid}
            onClick={() => {
              addWeight({ date, value: Math.round(num * 10) / 10, status });
              setVal("");
              toast("记下了");
            }}
          >
            记下
          </PrimaryButton>
        </div>
        <div className="card p-4">
          <div className="mb-2 text-sm font-semibold">最近 8 次</div>
          <ul className="divide-y divide-line">
            {[...weights].reverse().slice(0, 8).map((w) => (
              <li key={w.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-16 text-ink2">{dayjs(w.date).format("M月D日")}</span>
                <span className="flex-1">{w.value} kg</span>
                <span className="text-xs text-ink2">{STATUS.find((s) => s.id === w.status)?.label}</span>
                <button aria-label="删除" onClick={() => removeWeight(w.id)} className="p-1 text-ink2"><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** 自己画的平滑曲线，不引入图表库，不标注任何评价 */
function Curve({ data }: { data: WeightRecord[] }) {
  if (data.length < 2) return <div className="card p-6 text-center text-sm text-ink2">记两次以上就能看到趋势线</div>;
  const W = 340, H = 140, P = 24;
  const vals = data.map((d) => d.value);
  const min = Math.min(...vals) - 0.5, max = Math.max(...vals) + 0.5;
  const pts = data.map((d, i) => [P + (i * (W - 2 * P)) / (data.length - 1), H - P - ((d.value - min) / (max - min)) * (H - 2 * P)] as const);
  let path = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    path += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return (
    <div className="card p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <path d={`${path} L${pts[pts.length - 1][0]},${H - P} L${pts[0][0]},${H - P}Z`} fill="#B9A7E0" opacity=".15" />
        <path d={path} fill="none" stroke="#B9A7E0" strokeWidth="3" strokeLinecap="round" />
        {pts.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="4" fill="#fff" stroke="#B9A7E0" strokeWidth="2" />
            <text x={x} y={H - 6} textAnchor="middle" fontSize="10" fill="#8C837A">{dayjs(data[i].date).format("M/D")}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
