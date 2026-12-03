import { NextResponse } from "next/server";
import { z } from "zod";
import { PERSONAS, REPLY_RULES } from "@/data/personas";
import { isSafetyMessage } from "@/data/safety";
import { filterReply } from "@/lib/filters";

export const runtime = "nodejs";

const Body = z.object({
  persona: z.enum(["nuomi", "ayan", "shenxu"]),
  messages: z.array(z.object({ role: z.enum(["user", "buddy"]), text: z.string().max(500) })).max(20),
  context: z.string().max(400).optional(),
});

export async function POST(req: Request) {
  const base = process.env.CHAT_API_BASE;
  const key = process.env.CHAT_API_KEY;
  const model = process.env.CHAT_MODEL;
  if (!base || !key || !model) return NextResponse.json({ fallback: true });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ fallback: true });
  const { persona, messages, context } = parsed.data;
  const last = messages[messages.length - 1]?.text ?? "";
  // 危险信号由客户端安全模式处理，服务端也不走模型
  if (isSafetyMessage(last)) return NextResponse.json({ fallback: true });

  const p = PERSONAS[persona];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: ctrl.signal,
      body: JSON.stringify({
        model,
        temperature: 0.8,
        max_tokens: 120,
        messages: [
          { role: "system", content: `${p.system}\n示例语气：「${p.sample}」\n${REPLY_RULES}${context ? `\n用户今天的记录（只用于「看见事实」）：${context}` : ""}` },
          ...messages.map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text })),
        ],
      }),
    });
    if (!res.ok) return NextResponse.json({ fallback: true });
    const data = await res.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    return NextResponse.json({ text: filterReply(text, p.safe) });
  } catch {
    return NextResponse.json({ fallback: true });
  } finally {
    clearTimeout(timer);
  }
}
