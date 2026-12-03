import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const Item = z.object({
  name: z.string().min(1).max(20),
  category: z.enum(["staple", "meat", "veggie", "fruit", "drink", "dessert", "snack", "soup", "other"]),
  confidence: z.enum(["high", "medium", "low"]),
  bbox: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1), z.number().min(0).max(1), z.number().min(0).max(1)]).optional(),
});
const Items = z.array(Item).max(8);

const PROMPT = `你是食物识别器。只识别图片里有哪些食物，不要输出任何数值信息（不估算份量、重量或营养）。
只返回一个 JSON 数组，不要任何解释或 markdown。每个元素：
{"name":"中文食物名，≤8字","category":"staple|meat|veggie|fruit|drink|dessert|snack|soup|other","confidence":"high|medium|low","bbox":[x,y,w,h]}
bbox 为 0–1 归一化坐标，可省略。看不出食物就返回 []。`;

const Body = z.object({ image: z.string().startsWith("data:image/").max(8_000_000) });

export async function POST(req: Request) {
  const base = process.env.VISION_API_BASE;
  const key = process.env.VISION_API_KEY;
  const model = process.env.VISION_MODEL;
  if (!base || !key || !model) return NextResponse.json({ fallback: true });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ fallback: true });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: ctrl.signal,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: "system", content: PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: "识别这张照片里的食物。" },
              { type: "image_url", image_url: { url: parsed.data.image } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) return NextResponse.json({ fallback: true });
    const data = await res.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    const m = text.match(/\[[\s\S]*\]/);
    if (!m) return NextResponse.json({ fallback: true });
    const items = Items.safeParse(JSON.parse(m[0]));
    if (!items.success) return NextResponse.json({ fallback: true });
    return NextResponse.json({ items: items.data });
  } catch {
    return NextResponse.json({ fallback: true });
  } finally {
    clearTimeout(timer);
  }
}
