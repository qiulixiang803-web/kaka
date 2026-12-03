"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Avatar, PrimaryButton, Chip } from "@/components/common";
import { AVATAR_COUNT } from "@/data/art";
import { PERSONAS } from "@/data/personas";
import { GOAL_TEMPLATES } from "@/data/goals";
import { useApp } from "@/store/app";
import { ruleReply } from "@/lib/chat-engine";
import { today } from "@/lib/date";
import type { PersonaId } from "@/lib/types";

export default function Onboarding() {
  const router = useRouter();
  const finish = useApp((s) => s.finishOnboarding);
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState(0);
  const [persona, setPersona] = useState<PersonaId>("nuomi");
  const [trial, setTrial] = useState<string | null>(null);
  const [goal, setGoal] = useState<number | null>(null);

  function done(withGoal: boolean) {
    const t = withGoal && goal !== null ? GOAL_TEMPLATES[goal] : null;
    finish({
      nickname: nickname.trim() || "饭友",
      avatar,
      persona,
      goal: t ? { name: t.name, icon: t.icon, frequency: t.frequency, startDate: today(), visibility: "private" } : undefined,
    });
    router.replace("/");
  }

  return (
    <div className="safe-top flex min-h-full flex-col px-6 pb-8">
      <div className="flex items-center justify-between pt-5">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-tomato" : "w-1.5 bg-line"}`} />)}
        </div>
        <button onClick={() => done(false)} className="text-sm text-ink2">跳过</button>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }} className="flex flex-1 flex-col">
          {step === 0 && (
            <>
              <h1 className="mt-10 font-hand text-3xl">你好呀，我是咔卡</h1>
              <p className="mt-2 text-sm text-ink2">拍一张，贴一页。只记录，不评判。</p>
              <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={12} placeholder="怎么称呼你？" className="mt-8 h-12 rounded-2xl border border-line bg-white px-4 outline-none focus:border-tomato" />
              <div className="mt-6 grid grid-cols-4 gap-3">
                {Array.from({ length: AVATAR_COUNT }, (_, i) => (
                  <button key={i} aria-label={`头像${i + 1}`} onClick={() => setAvatar(i)} className={`justify-self-center rounded-full transition ${avatar === i ? "scale-110 ring-4 ring-tomato/60" : ""}`}>
                    <Avatar i={i} size={64} />
                  </button>
                ))}
              </div>
              <PrimaryButton className="mt-auto" onClick={() => setStep(1)}>下一步</PrimaryButton>
            </>
          )}
          {step === 1 && (
            <>
              <h1 className="mt-10 font-hand text-3xl">选一个饭搭子</h1>
              <p className="mt-2 text-sm text-ink2">TA 会陪你吃饭、听你说话。随时可以换。</p>
              <div className="mt-6 space-y-3">
                {Object.values(PERSONAS).map((p) => (
                  <button key={p.id} onClick={() => { setPersona(p.id); setTrial(null); }} className={`card flex w-full items-start gap-3 p-4 text-left ${persona === p.id ? "ring-2 ring-tomato" : ""}`}>
                    <div className="grid size-12 shrink-0 place-items-center rounded-full text-2xl" style={{ background: p.color }}>{p.emoji}</div>
                    <div>
                      <div className="font-semibold">{p.name} <span className="text-xs font-normal text-ink2">{p.title}</span></div>
                      <div className="mt-1 text-sm text-ink2">「{p.sample}」</div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="mt-4 rounded-2xl bg-white p-3 text-sm">
                <button onClick={() => setTrial(ruleReply(persona, "tired"))} className="text-tomato">试聊一句：「今天好累」→</button>
                {trial && <p className="mt-2">{PERSONAS[persona].emoji} {trial}</p>}
              </div>
              <PrimaryButton className="mt-auto" onClick={() => setStep(2)}>就TA了</PrimaryButton>
            </>
          )}
          {step === 2 && (
            <>
              <h1 className="mt-10 font-hand text-3xl">挑一个小目标</h1>
              <p className="mt-2 text-sm text-ink2">轻松一点就好，断了也没关系。</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {GOAL_TEMPLATES.map((g, i) => <Chip key={g.name} active={goal === i} onClick={() => setGoal(goal === i ? null : i)}>{g.icon} {g.name}</Chip>)}
              </div>
              <div className="mt-auto space-y-2">
                <PrimaryButton className="w-full" disabled={goal === null} onClick={() => done(true)}>开始吧</PrimaryButton>
                <button onClick={() => done(false)} className="h-11 w-full text-sm text-ink2">以后再说</button>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
