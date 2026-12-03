"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { PageHeader, PrimaryButton } from "@/components/common";
import { useApp } from "@/store/app";
import { genCode, TEAM_BADGES, TEAM_THEMES } from "@/lib/team";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export default function Create() {
  const router = useRouter();
  const { addTeam, nickname, avatar } = useApp();
  const [name, setName] = useState("");
  const [badge, setBadge] = useState(TEAM_BADGES[0]);
  const [theme, setTheme] = useState(TEAM_THEMES[0].id);
  const [size, setSize] = useState(6);
  const [created, setCreated] = useState<string | null>(null);

  function create() {
    const code = genCode();
    addTeam({
      id: nanoid(),
      name: name.trim().slice(0, 12),
      badge,
      theme,
      size,
      code,
      members: [{ id: "me", name: nickname || "我", avatar, isMe: true, checkins: [], cheersSent: [], newFoods: 0, stickersThisWeek: 0, weeklyTaskDone: false }],
      feed: [],
      nudges: [],
      hideMyRank: false,
    });
    setCreated(code);
  }

  return (
    <div>
      <PageHeader title="创建小队" />
      <div className="space-y-5 px-5 pb-10 pt-4">
        <Field label="队名">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={12} placeholder="比如：晚饭搭子" className="h-12 w-full rounded-2xl border border-line bg-white px-4 outline-none focus:border-tomato" />
        </Field>
        <Field label="徽章">
          <div className="flex flex-wrap gap-2">
            {TEAM_BADGES.map((b) => (
              <button key={b} onClick={() => setBadge(b)} className={`grid size-12 place-items-center rounded-2xl bg-white text-2xl ${badge === b ? "ring-2 ring-tomato" : ""}`}>{b}</button>
            ))}
          </div>
        </Field>
        <Field label="主题">
          <div className="flex gap-2">
            {TEAM_THEMES.map((t) => (
              <button key={t.id} onClick={() => setTheme(t.id)} className={`flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm ${theme === t.id ? "ring-2 ring-tomato" : ""}`}>
                <span className="size-3 rounded-full" style={{ background: t.color }} />{t.name}
              </button>
            ))}
          </div>
        </Field>
        <Field label={`人数上限：${size} 人`}>
          <input type="range" min={3} max={8} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-tomato" />
        </Field>
        <PrimaryButton className="w-full" disabled={!name.trim()} onClick={create}>创建并生成口令</PrimaryButton>
      </div>

      <Dialog open={!!created} onOpenChange={(o) => { if (!o) router.push("/team"); }}>
        <DialogContent className="max-w-[340px] rounded-3xl text-center">
          <DialogHeader>
            <DialogTitle>小队建好啦 {badge}</DialogTitle>
            <DialogDescription>把口令发给朋友，让 TA 输入就能加入</DialogDescription>
          </DialogHeader>
          <div className="font-mono text-3xl tracking-[.3em]">{created}</div>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(created!);
                toast("口令已复制");
              } catch {
                toast("复制没成功，手动记一下口令吧");
              }
            }}
            className="mx-auto flex items-center gap-1 text-sm text-tomato"
          >
            <Copy className="size-4" />复制口令
          </button>
          <PrimaryButton onClick={() => router.push("/team")}>去小队</PrimaryButton>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="text-sm text-ink2">{label}</div>
      {children}
    </div>
  );
}
