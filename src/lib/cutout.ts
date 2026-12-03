"use client";
import { canvasToBlob, cropByBBox, loadImage } from "./image";
import { fetchStatus } from "./status";

export type CutoutMethod = "api" | "local" | "fallback";
export type CutoutResult = { blob: Blob; method: CutoutMethod };
export type FallbackShape = "rounded" | "circle";

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    p.then((v) => (clearTimeout(t), resolve(v)), (e) => (clearTimeout(t), reject(e)));
  });
}

async function apiCutout(blob: Blob): Promise<Blob> {
  const fd = new FormData();
  fd.append("image", blob, "image");
  const res = await withTimeout(fetch("/api/remove-bg", { method: "POST", body: fd }), 16000);
  if (!res.ok) throw new Error("api failed");
  return res.blob();
}

async function localCutout(blob: Blob, onProgress?: (p: number, firstTime: boolean) => void): Promise<Blob> {
  const mod = await import("@imgly/background-removal");
  const firstTime = !localStorage.getItem("kaka-bgr-ready");
  return withTimeout(
    mod
      .removeBackground(blob, {
        output: { format: "image/png" },
        progress: (key: string, current: number, total: number) => {
          if (key.startsWith("fetch")) onProgress?.(total ? current / total : 0, firstTime);
        },
      })
      .then((b) => {
        localStorage.setItem("kaka-bgr-ready", "1");
        return b;
      }),
    20000,
  );
}

/** 兜底：圆角矩形或圆形裁切 */
export async function shapeCutout(blob: Blob, shape: FallbackShape = "rounded"): Promise<Blob> {
  const img = await loadImage(blob);
  const side = Math.min(img.width, img.height, 900);
  const c = document.createElement("canvas");
  c.width = c.height = side;
  const ctx = c.getContext("2d")!;
  ctx.beginPath();
  if (shape === "circle") ctx.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2);
  else ctx.roundRect(0, 0, side, side, side * 0.16);
  ctx.clip();
  const s = Math.min(img.width, img.height);
  ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, side, side);
  return canvasToBlob(c);
}

/** 三级兜底：服务端 → 浏览器端 → 形状裁切。保证一定返回 */
export async function makeCutout(
  imageBlob: Blob,
  bbox?: [number, number, number, number],
  opts: { onProgress?: (p: number, firstTime: boolean) => void; fallbackShape?: FallbackShape } = {},
): Promise<CutoutResult> {
  let src = imageBlob;
  if (bbox) src = await cropByBBox(imageBlob, bbox, 0.1).catch(() => imageBlob);
  const status = await fetchStatus();
  if (status.removeBg) {
    try {
      return { blob: await apiCutout(src), method: "api" };
    } catch {
      /* 进入第 2 级 */
    }
  }
  if (typeof navigator === "undefined" || navigator.onLine !== false) {
    try {
      return { blob: await localCutout(src, opts.onProgress), method: "local" };
    } catch {
      /* 进入第 3 级 */
    }
  }
  return { blob: await shapeCutout(src, opts.fallbackShape), method: "fallback" };
}
