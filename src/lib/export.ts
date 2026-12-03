"use client";

export async function dataUrlToBlob(url: string): Promise<Blob> {
  return (await fetch(url)).blob();
}

export const isIOS = () => typeof navigator !== "undefined" && /iP(hone|ad|od)/.test(navigator.userAgent);

/**
 * 保存图片：优先 navigator.share({ files })；否则 <a download>；
 * iOS 下 a[download] 不可靠，返回 "preview" 让调用方弹全屏预览「长按保存」。
 */
export async function saveImage(dataUrl: string, filename: string): Promise<"shared" | "downloaded" | "preview" | "cancelled"> {
  const blob = await dataUrlToBlob(dataUrl);
  const file = new File([blob], filename, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "咔卡手帐" });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
    }
  }
  if (isIOS()) return "preview";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "downloaded";
}
