"use client";

export function loadImage(src: string | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = typeof src === "string" ? src : URL.createObjectURL(src);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("图片读取失败"));
    img.src = url;
  });
}

export function canvasToBlob(c: HTMLCanvasElement, type = "image/png", q?: number): Promise<Blob> {
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("导出失败"))), type, q));
}

/** 长边缩到 maxSide，转 JPEG（支持 WebP 的话优先 WebP） */
export async function compressImage(file: Blob, maxSide = 1600): Promise<Blob> {
  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
  } catch {
    source = await loadImage(file);
  }
  const w = source.width, h = source.height;
  const r = Math.min(1, maxSide / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * r);
  c.height = Math.round(h * r);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(source, 0, 0, c.width, c.height);
  const webp = await canvasToBlob(c, "image/webp", 0.86).catch(() => null);
  if (webp && webp.type === "image/webp") return webp;
  return canvasToBlob(c, "image/jpeg", 0.86);
}

/** 按 0–1 归一化 bbox 外扩 pad 裁剪 */
export async function cropByBBox(blob: Blob, bbox: [number, number, number, number], pad = 0.1): Promise<Blob> {
  const img = await loadImage(blob);
  const [x, y, w, h] = bbox;
  const px = w * pad, py = h * pad;
  const sx = Math.max(0, (x - px) * img.width);
  const sy = Math.max(0, (y - py) * img.height);
  const sw = Math.min(img.width - sx, (w + 2 * px) * img.width);
  const sh = Math.min(img.height - sy, (h + 2 * py) * img.height);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(sw));
  c.height = Math.max(1, Math.round(sh));
  c.getContext("2d")!.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return canvasToBlob(c, "image/png");
}

export function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
}
