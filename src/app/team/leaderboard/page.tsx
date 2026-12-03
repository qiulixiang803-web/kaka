"use client";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { PageHeader, Avatar, EmptyState } from "@/components/common";
import { useApp, currentTeam } from "@/store/app";
import { memberStats } from "@/lib/team";
import { ENERGY_RULES } from "@/lib/energy";
import { db } from "@/db";
import { weekDays } from "@/components/goal-dots";

const TABS = [
  { id: "energy", name: "小队周榜", unit: "能量" },
  { id: "streak", name: "连续记录", unit: "天" },
  { id: "stickers", name: "图鉴榜", unit: "张" },
  { id: "cheers", name: "夸夸榜", unit: "次" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function Leaderboard() {
  const team = useApp(currentTeam);
  const { updateTeam, nickname } = useApp();
  const [tab, setTab] = useState<Tab>("energy");
  const myStickers = useLiveQuery(() => db().stickers.where("date").anyOf(weekDays()).count(), []);

  if (!team) return <div><PageHeader title="排行榜" /><EmptyState text="先加入一个小队吧" /></div>;

  const rows = team.members
    .map((m) => ({ m, s: memberStats(m, myStickers) }))
    .sort((a, b) => b.s[tab] - a.s[tab]);
  const t = TABS.find((x) => x.id === tab)!;

  return (
    <div>
      <PageHeader title="排行榜" />
      <div className="px-4 pb-8">
        <div className="mb-4 grid grid-cols-4 rounded-full bg-white p-1 text-[13px]">
          {TABS.map((x) => (
            <button key={x.id} onClick={() => setTab(x.id)} className={`rounded-full py-1.5 ${tab === x.id ? "bg-tomato text-white" : "text-ink2"}`}>{x.name}</button>
          ))}
        </div>
        <ol className="card divide-y divide-line">
          {rows.map(({ m, s }, i) => {
            const hide = m.isMe && team.hideMyRank;
            return (
              <li key={m.id} className={`flex items-center gap-3 p-3 ${m.isMe ? "bg-butter/15" : ""}`}>
                <span className="w-6 text-center font-hand text-lg">{hide ? "·" : ["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
                <Avatar i={m.avatar} size={40} />
                <span className="flex-1 text-sm">{m.isMe ? `${nickname || "我"}（我）` : m.name}</span>
                <span className="font-hand text-lg">{hide ? "已隐藏" : <>{s[tab]} <span className="text-xs text-ink2">{t.unit}</span></>}</span>
              </li>
            );
          })}
        </ol>
        <label className="mt-4 flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm">
          隐藏我的排名
          <input type="checkbox" checked={team.hideMyRank} onChange={(e) => updateTeam(team.id, (x) => ({ ...x, hideMyRank: e.target.checked }))} className="size-5 accent-tomato" />
        </label>
        {tab === "energy" && (
          <p className="mt-4 text-xs leading-relaxed text-ink2">
            能量是打卡积分：打卡 {ENERGY_RULES.checkin}/天，送出鼓励 {ENERGY_RULES.cheer}/次（每周最多 {ENERGY_RULES.cheerCap}），完成周任务 {ENERGY_RULES.weeklyTask}，尝试新食物 {ENERGY_RULES.newFood}/种。
          </p>
        )}
      </div>
    </div>
  );
}
