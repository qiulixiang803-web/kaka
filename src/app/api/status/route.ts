import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  const vision = !!(process.env.VISION_API_BASE && process.env.VISION_API_KEY && process.env.VISION_MODEL);
  const chat = !!(process.env.CHAT_API_BASE && process.env.CHAT_API_KEY && process.env.CHAT_MODEL);
  const removeBg = !!process.env.REMOVE_BG_API_KEY;
  return NextResponse.json({ vision, chat, removeBg, demo: !vision && !chat && !removeBg });
}
