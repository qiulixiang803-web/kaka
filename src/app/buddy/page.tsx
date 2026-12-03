"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import { Send, Phone } from "lucide-react";
import { PageHeader } from "@/components/common";
import { useApp } from "@/store/app";
import { PERSONAS } from "@/data/personas";
import { MEMES, svgUrl } from "@/data/art";
import { SAFETY_CARD } from "@/data/safety";
import { dangerReply, detectIntent, extractFoods, mealFromText, memeFor, ruleReply } from "@/lib/chat-engine";
import { filterReply } from "@/lib/filters";
import { fetchStatus } from "@/lib/status";
import { MEAL_LABEL, mealByTime, nowTime, today } from "@/lib/date";
import { emojiFor, findFood } from "@/data/foods";
import { commitDraft } from "@/lib/records";
import { db } from "@/db";
import type { ChatMessage, PersonaId } from "@/lib/types";

const QUICK = ["帮我记一餐", "今天好累", "夸夸我", "这周怎么样"];
const allMemes = Object.values(MEMES).flat();

export default function Buddy() {
  const router = useRouter();
  const { persona, chat, pushChat, updateChat, set } = useApp();
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const p = PERSONAS[persona];
  // 安全模式：最近一条搭子消息是关心卡片时，不再出现记录引导
  const safeMode = [...chat].reverse().find((m) => m.role === "buddy")?.safety === true;

  useEffect(() => {
    if (chat.length === 0) pushChat({ role: "buddy", text: ruleReply(persona, "chat") });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [chat.length, typing]);

  async function reply(userText: string) {
    const intent = detectIntent(userText);
    setTyping(true);
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 500));

    if (intent === "danger") {
      pushChat({ role: "buddy", text: dangerReply(persona), safety: true });
      setTyping(false);
      return;
    }

    const inSafety = [...useApp.getState().chat].reverse().find((m) => m.role === "buddy")?.safety === true;
    if (intent === "record" && !inSafety) {
      const foods = extractFoods(userText);
      if (foods.length) {
        pushChat({
          role: "buddy",
          text: filterReply(ruleReply(persona, "record", { food: foods[0] }).replace(/记下(啦|了)/, "帮你写好草稿了"), p.safe),
          draft: { items: foods, meal: mealFromText(userText, mealByTime()), time: nowTime(), status: "pending" },
        });
        setTyping(false);
        return;
      }
      if (/帮我记/.test(userText)) {
        pushChat({ role: "buddy", text: persona === "ayan" ? "说吧，吃了啥？" : persona === "shenxu" ? "好，吃了什么呢？慢慢说。" : "好呀！吃了啥？告诉我 🍙" });
        setTyping(false);
        return;
      }
    }

    let out = "";
    const status = await fetchStatus();
    if (status.chat) {
      try {
        const entries = await db().entries.where("date").equals(today()).toArray();
        const context = entries.map((e) => `${MEAL_LABEL[e.meal]}${e.time} ${e.items.map((i) => i.name).join("、")}`).join("；");
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            persona,
            context,
            messages: [...useApp.getState().chat.filter((m) => !m.safety).slice(-10).map((m) => ({ role: m.role, text: m.text }))],
          }),
        });
        const data = await res.json();
        if (data.text) out = filterReply(data.text, p.safe);
      } catch {
        /* 降级规则引擎 */
      }
    }
    if (!out) out = inSafety ? dangerReply(persona) : ruleReply(persona, intent === "record" ? "chat" : intent);
    pushChat({ role: "buddy", text: out, meme: inSafety ? undefined : memeFor(persona, intent) });
    setTyping(false);
  }

  function send(t = text) {
    const v = t.trim();
    if (!v || typing) return;
    pushChat({ role: "user", text: v.slice(0, 300) });
    setText("");
    void reply(v);
  }

  async function saveDraft(m: ChatMessage) {
    if (!m.draft) return;
    try {
      const e = await commitDraft({
        recognized: true,
        items: m.draft.items.map((n) => ({ id: nanoid(), name: n, category: findFood(n)?.category ?? "other", emoji: emojiFor(n) })),
        meal: m.draft.meal,
        time: m.draft.time,
        date: today(),
      });
      updateChat(m.id, { draft: { ...m.draft, status: "saved" } });
      useApp.getState().bumpFoods(m.draft.items);
      toast("记下啦，已贴进今天的手帐", { action: { label: "去看看", onClick: () => router.push(`/journal/${e.date}/edit`) } });
    } catch {
      toast("没存上，再点一次试试");
    }
  }

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title={`${p.name} · ${p.title}`}
        onBack={() => router.push("/")}
        right={
          <select aria-label="换搭子" value={persona} onChange={(e) => set({ persona: e.target.value as PersonaId })} className="mr-1 rounded-full border border-line bg-white px-2 py-1 text-xs">
            {Object.values(PERSONAS).map((x) => (
              <option key={x.id} value={x.id}>
                {x.emoji} {x.name}
              </option>
            ))}
          </select>
        }
      />
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3 no-scrollbar">
        {chat.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} gap-2`}>
            {m.role === "buddy" && (
              <div className="grid size-9 shrink-0 place-items-center rounded-full text-xl" style={{ background: p.color }}>
                {p.emoji}
              </div>
            )}
            <div className="max-w-[78%] space-y-2">
              <div className={`rounded-3xl px-4 py-2.5 text-[15px] ${m.role === "user" ? "rounded-br-md bg-tomato text-white" : "rounded-bl-md bg-white"}`}>{m.text}</div>
              {m.meme && (() => {
                const mm = allMemes.find((x) => x.id === m.meme);
                // eslint-disable-next-line @next/next/no-img-element
                return mm ? <img src={svgUrl(mm.svg)} alt="" className="size-24" /> : null;
              })()}
              {m.draft && (
                <div className="card space-y-2 p-3">
                  <div className="text-xs text-ink2">记录草稿 · {MEAL_LABEL[m.draft.meal]} {m.draft.time}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {m.draft.items.map((n) => (
                      <span key={n} className="rounded-full bg-cream px-2.5 py-1 text-sm">{emojiFor(n)} {n}</span>
                    ))}
                  </div>
                  {m.draft.status === "pending" ? (
                    <div className="flex gap-2">
                      <button onClick={() => saveDraft(m)} className="h-9 flex-1 rounded-full bg-tomato text-sm font-medium text-white">记下</button>
                      <button onClick={() => updateChat(m.id, { draft: { ...m.draft!, status: "dismissed" } })} className="h-9 flex-1 rounded-full border border-line text-sm">不用</button>
                    </div>
                  ) : (
                    <div className="text-xs text-ink2">{m.draft.status === "saved" ? "✓ 已记下" : "没记，好的"}</div>
                  )}
                </div>
              )}
              {m.safety && (
                <div className="card space-y-1.5 border border-taro/40 p-3">
                  <div className="flex items-center gap-1.5 text-sm font-semibold"><Phone className="size-4 text-taro" />{SAFETY_CARD.title}</div>
                  {SAFETY_CARD.lines.map((l) => (
                    <div key={l} className="text-sm text-ink2">{l}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {typing && <div className="ml-11 w-14 rounded-3xl bg-white px-4 py-2.5 text-ink2">···</div>}
      </div>
      <div className="safe-bottom border-t border-line bg-white px-3 pb-2 pt-2">
        <div className="mb-2 flex gap-2 overflow-x-auto no-scrollbar">
          {(safeMode ? ["我想聊聊", "谢谢你"] : QUICK).map((q) => (
            <button key={q} onClick={() => send(q)} className="shrink-0 rounded-full bg-cream px-3 py-1.5 text-[13px]">{q}</button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`和${p.name}说点什么…`} className="h-11 flex-1 rounded-full bg-cream px-4 text-[15px] outline-none" />
          <button aria-label="发送" disabled={!text.trim() || typing} className="grid size-11 place-items-center rounded-full bg-tomato text-white disabled:opacity-40"><Send className="size-5" /></button>
        </form>
      </div>
    </div>
  );
}
