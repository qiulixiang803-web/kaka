"use client";
import { canvasToBlob, loadImage } from "./image";

export type StickerOptions = { outline?: number; maxSide?: number; badge?: string };

/** 透明 PNG → 白色模切描边 + 柔和投影的贴纸 PNG */
export async function makeSticker(cutoutPng: Blob, options: StickerOptions = {}): Promise<Blob> {
  const img = await loadImage(cutoutPng);
  const maxSide = options.maxSide ?? 640;
  const r0 = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * r0));
  const h = Math.max(1, Math.round(img.height * r0));

  // 先裁掉透明边
  const tmp = document.createElement("canvas");
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext("2d", { willReadFrequently: true })!;
  tctx.drawImage(img, 0, 0, w, h);
  const box = alphaBounds(tctx, w, h) ?? { x: 0, y: 0, w, h };

  const outline = options.outline ?? 12;
  const pad = outline + 16;
  const W = box.w + pad * 2;
  const H = box.h + pad * 2;

  // 白色剪影：图像为蒙版，白色填充
  const sil = document.createElement("canvas");
  sil.width = box.w;
  sil.height = box.h;
  const sctx = sil.getContext("2d")!;
  sctx.drawImage(tmp, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  sctx.globalCompositeOperation = "source-in";
  sctx.fillStyle = "#fff";
  sctx.fillRect(0, 0, box.w, box.h);

  // 膨胀：圆周 24 个偏移点 + 中间半径一圈
  const outlineC = document.createElement("canvas");
  outlineC.width = W;
  outlineC.height = H;
  const octx = outlineC.getContext("2d")!;
  for (const rr of [outline, outline * 0.5]) {
    const steps = rr === outline ? 24 : 12;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      octx.drawImage(sil, pad + Math.cos(a) * rr, pad + Math.sin(a) * rr);
    }
  }
  octx.drawImage(sil, pad, pad);

  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d")!;
  // 投影
  ctx.save();
  ctx.shadowColor = "rgba(47,42,38,.18)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  ctx.drawImage(outlineC, 0, 0);
  ctx.restore();
  // 白边 + 原图
  ctx.drawImage(outlineC, 0, 0);
  ctx.drawImage(tmp, box.x, box.y, box.w, box.h, pad, pad, box.w, box.h);

  if (options.badge) {
    const s = Math.max(48, Math.min(W, H) * 0.22);
    ctx.beginPath();
    ctx.arc(W - s * 0.7, s * 0.7, s * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = "#FFD37E";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.font = `${s * 0.6}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(options.badge, W - s * 0.7, s * 0.72);
  }
  return canvasToBlob(out, "image/png");
}

function alphaBounds(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const d = ctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 12) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** 没有照片时（纯文字记录）用 emoji 生成贴纸 */
export async function emojiSticker(emoji: string): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = c.height = 320;
  const ctx = c.getContext("2d")!;
  ctx.font = "220px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, 160, 175);
  return makeSticker(await canvasToBlob(c), { maxSide: 320, outline: 10 });
}
