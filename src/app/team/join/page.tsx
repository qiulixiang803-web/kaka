"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader, PrimaryButton } from "@/components/common";
import { useApp } from "@/store/app";
import { seedMockTeam } from "@/db/seed";

export default function Join() {
  const router = useRouter();
  const { addTeam, teams, nickname, avatar, set } = useApp();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  function join() {
    const c = code.trim().toUpperCase();
    const existing = teams.find((t) => t.code === c);
    if (existing) {
      set({ currentTeamId: existing.id });
      toast(`你已经在「${existing.name}」里啦`);
      router.push("/team");
      return;
    }
    if (c === "KAKA88") {
      const t = seedMockTeam(nickname || "我", avatar);
      addTeam(t);
      toast(`加入「${t.name}」啦！`);
      router.push("/team");
      return;
    }
    setErr("没找到这个小队，再核对一下口令");
  }

  return (
    <div>
      <PageHeader title="加入小队" />
      <div className="space-y-4 px-5 pt-6">
        <p className="text-sm text-ink2">输入朋友给你的 6 位口令</p>
        <input
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase().slice(0, 6)); setErr(""); }}
          placeholder="比如 KAKA88"
          className="h-14 w-full rounded-2xl border border-line bg-white text-center font-mono text-2xl tracking-[.4em] outline-none focus:border-tomato"
        />
        {err && <p className="text-center text-sm text-ink2">{err}</p>}
        <PrimaryButton className="w-full" disabled={code.length !== 6} onClick={join}>加入</PrimaryButton>
        <p className="text-center text-xs text-ink2">演示口令：KAKA88</p>
      </div>
    </div>
  );
}
