import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX = 10 * 1024 * 1024;

/** 转发到 remove.bg（或兼容服务，REMOVE_BG_API_URL 可覆盖） */
export async function POST(req: Request) {
  const key = process.env.REMOVE_BG_API_KEY;
  if (!key) return NextResponse.json({ error: "not_configured" }, { status: 501 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof Blob) || file.size > MAX || !file.type.startsWith("image/"))
    return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const out = new FormData();
  out.append("image_file", file, "image");
  out.append("size", "auto");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(process.env.REMOVE_BG_API_URL || "https://api.remove.bg/v1.0/removebg", {
      method: "POST",
      headers: { "X-Api-Key": key },
      body: out,
      signal: ctrl.signal,
    });
    if (!res.ok) return NextResponse.json({ error: "upstream" }, { status: 502 });
    const buf = await res.arrayBuffer();
    return new NextResponse(buf, { headers: { "Content-Type": "image/png" } });
  } catch {
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
