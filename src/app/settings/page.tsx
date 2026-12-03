"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronRight, Target, Scale, Download, Trash2, Info, Shield, Bell, PencilLine } from "lucide-react";
import { useApp } from "@/store/app";
import { Avatar } from "@/components/common";
import { PERSONAS } from "@/data/personas";
import { db } from "@/db";
import { blobToDataUrl } from "@/lib/image";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AVATAR_COUNT } from "@/data/art";
import type { PersonaId } from "@/lib/types";

export default function Settings() {
  const router = useRouter();
  const s = useApp();
  const [confirm, setConfirm] = useState(false);
  const [profile, setProfile] = useState(false);
  const [name, setName] = useState(s.nickname);

  async function exportJson() {
    try {
      const d = db();
      const [entries, pages, stickers] = await Promise.all([d.entries.toArray(), d.journalPages.toArray(), d.stickers.toArray()]);
      const stickerData = await Promise.all(stickers.map(async (x) => ({ ...x, blob: await blobToDataUrl(x.blob) })));
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { hydrated, pendingRecord, ...app } = useApp.getState();
      const json = JSON.stringify({ exportedAt: new Date().toISOString(), app: JSON.parse(JSON.stringify(app)), entries, journalPages: pages, stickers: stickerData }, null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      a.download = `kaka-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      toast("数据已导出");
    } catch {
      toast("导出没成功，再试一次");
    }
  }

  async function clearAll() {
    const d = db();
    await Promise.all([d.entries.clear(), d.stickers.clear(), d.images.clear(), d.journalPages.clear(), d.meta.clear()]);
    await d.meta.put({ key: "seeded", value: -1 }); // 清空后不再写入种子数据
    s.resetAll();
    sessionStorage.clear();
    setConfirm(false);
    router.replace("/onboarding");
  }

  return (
    <div className="safe-top px-4 pb-8">
      <button onClick={() => setProfile(true)} className="card mt-5 flex w-full items-center gap-3 p-4 text-left">
        <Avatar i={s.avatar} size={56} />
        <div className="flex-1">
          <div className="text-lg font-semibold">{s.nickname || "未命名"}</div>
          <div className="text-xs text-ink2">搭子：{PERSONAS[s.persona].emoji} {PERSONAS[s.persona].name}</div>
        </div>
        <PencilLine className="size-4 text-ink2" />
      </button>

      <Group>
        <LinkRow href="/goals" icon={<Target className="size-5 text-tomato" />} label="小目标" />
        {s.settings.weightEnabled && <LinkRow href="/weight" icon={<Scale className="size-5 text-taro" />} label="体重（仅自己可见）" />}
      </Group>

      <Group title="搭子">
        <div className="grid grid-cols-3 gap-2 p-3">
          {Object.values(PERSONAS).map((p) => (
            <button key={p.id} onClick={() => s.set({ persona: p.id as PersonaId })} className={`rounded-2xl p-2 text-center ${s.persona === p.id ? "ring-2 ring-tomato" : ""}`} style={{ background: p.color }}>
              <div className="text-2xl">{p.emoji}</div>
              <div className="text-sm font-medium">{p.name}</div>
              <div className="text-[10px] text-ink2">{p.title}</div>
            </button>
          ))}
        </div>
      </Group>

      <Group title="通知（仅保存偏好）">
        <Toggle icon={<Bell className="size-5 text-butter" />} label="饭点提醒" checked={s.settings.notifyMeal} onChange={(v) => s.setSettings({ notifyMeal: v })} />
        <Toggle icon={<Bell className="size-5 text-matcha" />} label="小队动态提醒" checked={s.settings.notifyTeam} onChange={(v) => s.setSettings({ notifyTeam: v })} />
      </Group>

      <Group title="隐私与显示">
        <Toggle icon={<Scale className="size-5 text-taro" />} label="体重模块" checked={s.settings.weightEnabled} onChange={(v) => s.setSettings({ weightEnabled: v })} />
        <Toggle icon={<Shield className="size-5 text-matcha" />} label="队友可以看我的主页" checked={s.settings.shareProfile} onChange={(v) => s.setSettings({ shareProfile: v })} />
        <Toggle icon={<span className="text-lg">🖋️</span>} label="导出图带水印（Pro 去水印）" checked={s.settings.watermark} onChange={(v) => s.setSettings({ watermark: v })} />
        <Toggle icon={<span className="text-lg">🎉</span>} label="打卡纸屑动效" checked={s.settings.confetti} onChange={(v) => s.setSettings({ confetti: v })} />
      </Group>

      <Group title="数据">
        <button onClick={exportJson} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm"><Download className="size-5 text-ink2" /><span className="flex-1">导出全部数据（JSON）</span><ChevronRight className="size-4 text-ink2" /></button>
        <button onClick={() => setConfirm(true)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm"><Trash2 className="size-5 text-ink2" /><span className="flex-1">清空所有数据</span><ChevronRight className="size-4 text-ink2" /></button>
      </Group>

      <Group title="关于">
        <div className="space-y-2 px-4 py-3.5 text-sm">
          <div className="flex items-center gap-2"><Info className="size-5 text-ink2" />咔卡 Kaka · 只记录，不评判的饮食手帐</div>
          <p className="rounded-2xl bg-cream p-3 text-xs leading-relaxed text-ink2">本应用不提供医疗或营养建议。如果你在饮食或情绪上感到困扰，请寻求专业医生或心理咨询师的帮助。全国心理援助热线 12356。</p>
          <p className="text-xs text-ink2">抠图能力使用 @imgly/background-removal（AGPL-3.0），仅供演示。</p>
        </div>
      </Group>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="max-w-[340px] rounded-3xl">
          <DialogHeader>
            <DialogTitle>真的要清空吗？</DialogTitle>
            <DialogDescription>所有记录、贴纸、手帐、目标和体重都会被删除，而且找不回来。建议先导出一份。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <button onClick={clearAll} className="h-11 rounded-full bg-ink text-sm text-white">确认清空</button>
            <button onClick={() => setConfirm(false)} className="h-10 text-sm text-ink2">再想想</button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={profile} onOpenChange={setProfile}>
        <DialogContent className="max-w-[340px] rounded-3xl">
          <DialogHeader><DialogTitle>改一下资料</DialogTitle></DialogHeader>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={12} className="h-11 rounded-2xl border border-line px-4" />
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: AVATAR_COUNT }, (_, i) => (
              <button key={i} onClick={() => s.set({ avatar: i })} className={`rounded-full ${s.avatar === i ? "ring-2 ring-tomato" : ""}`}><Avatar i={i} size={60} /></button>
            ))}
          </div>
          <button
            disabled={!name.trim()}
            onClick={() => {
              s.set({ nickname: name.trim(), teams: s.teams.map((t) => ({ ...t, members: t.members.map((m) => (m.isMe ? { ...m, name: name.trim(), avatar: s.avatar } : m)) })) });
              setProfile(false);
            }}
            className="h-11 rounded-full bg-tomato text-sm text-white disabled:opacity-50"
          >
            保存
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="mt-4">
      {title && <h2 className="mb-1.5 px-2 text-xs text-ink2">{title}</h2>}
      <div className="card divide-y divide-line overflow-hidden">{children}</div>
    </section>
  );
}
function LinkRow({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return <Link href={href} className="flex items-center gap-3 px-4 py-3.5 text-sm">{icon}<span className="flex-1">{label}</span><ChevronRight className="size-4 text-ink2" /></Link>;
}
function Toggle({ icon, label, checked, onChange }: { icon: React.ReactNode; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 px-4 py-3.5 text-sm">
      {icon}
      <span className="flex-1">{label}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-10 rounded-full transition ${checked ? "bg-matcha" : "bg-line"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
      </button>
    </label>
  );
}
