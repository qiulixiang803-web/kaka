"use client";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Eraser, Paintbrush, Undo2 } from "lucide-react";
import { loadImage, canvasToBlob } from "@/lib/image";

export type TrimMode = "cutout" | "original" | "circle";
export type TrimHandle = { exportPng: () => Promise<Blob> };

type Props = { source: Blob; cutout: Blob | null; cutoutIsShape: boolean };

/** 修边：原图 + alpha 遮罩两层 canvas，画笔修改遮罩，最终合成 PNG */
export const TrimEditor = forwardRef<TrimHandle, Props>(function TrimEditor({ source, cutout, cutoutIsShape }, ref) {
  const viewRef = useRef<HTMLCanvasElement>(null);
  const origRef = useRef<HTMLCanvasElement | null>(null);
  const maskRef = useRef<HTMLCanvasElement | null>(null);
  const undoRef = useRef<ImageData | null>(null);
  const drawing = useRef(false);
  const [mode, setMode] = useState<TrimMode>(cutout && !cutoutIsShape ? "cutout" : "circle");
  const [tool, setTool] = useState<"erase" | "restore">("erase");
  const [brush, setBrush] = useState(28);
  const [canUndo, setCanUndo] = useState(false);
  const [ready, setReady] = useState(false);

  const render = useCallback(() => {
    const v = viewRef.current, o = origRef.current, m = maskRef.current;
    if (!v || !o || !m) return;
    const ctx = v.getContext("2d")!;
    ctx.clearRect(0, 0, v.width, v.height);
    const tmp = document.createElement("canvas");
    tmp.width = o.width;
    tmp.height = o.height;
    const t = tmp.getContext("2d")!;
    t.drawImage(o, 0, 0);
    t.globalCompositeOperation = "destination-in";
    t.drawImage(m, 0, 0);
    // 被擦掉的区域淡淡显示
    ctx.globalAlpha = 0.15;
    ctx.drawImage(o, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(tmp, 0, 0);
  }, []);

  const buildMask = useCallback(
    async (m: TrimMode) => {
      const o = origRef.current;
      if (!o) return;
      const mask = document.createElement("canvas");
      mask.width = o.width;
      mask.height = o.height;
      const ctx = mask.getContext("2d")!;
      const side = Math.min(o.width, o.height);
      const ox = (o.width - side) / 2, oy = (o.height - side) / 2;
      ctx.fillStyle = "#000";
      if (m === "original") ctx.fillRect(0, 0, o.width, o.height);
      else if (m === "circle") {
        ctx.beginPath();
        ctx.arc(o.width / 2, o.height / 2, side / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (cutout && !cutoutIsShape) {
        const ci = await loadImage(cutout);
        ctx.drawImage(ci, 0, 0, o.width, o.height);
      } else {
        ctx.beginPath();
        ctx.roundRect(ox, oy, side, side, side * 0.16);
        ctx.fill();
      }
      maskRef.current = mask;
      undoRef.current = null;
      setCanUndo(false);
      render();
    },
    [cutout, cutoutIsShape, render],
  );

  useEffect(() => {
    let alive = true;
    (async () => {
      const img = await loadImage(source);
      if (!alive) return;
      const r = Math.min(1, 1000 / Math.max(img.width, img.height));
      const o = document.createElement("canvas");
      o.width = Math.round(img.width * r);
      o.height = Math.round(img.height * r);
      o.getContext("2d")!.drawImage(img, 0, 0, o.width, o.height);
      origRef.current = o;
      if (viewRef.current) {
        viewRef.current.width = o.width;
        viewRef.current.height = o.height;
      }
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [source]);

  useEffect(() => {
    if (ready) buildMask(mode);
  }, [ready, mode, buildMask]);

  useImperativeHandle(ref, () => ({
    exportPng: async () => {
      const o = origRef.current!, m = maskRef.current!;
      const out = document.createElement("canvas");
      out.width = o.width;
      out.height = o.height;
      const ctx = out.getContext("2d")!;
      ctx.drawImage(o, 0, 0);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(m, 0, 0);
      return canvasToBlob(out);
    },
  }));

  function point(e: React.PointerEvent) {
    const v = viewRef.current!;
    const rect = v.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * v.width, y: ((e.clientY - rect.top) / rect.height) * v.height, k: v.width / rect.width };
  }
  function stroke(e: React.PointerEvent, last?: { x: number; y: number }) {
    const m = maskRef.current;
    if (!m) return;
    const p = point(e);
    const ctx = m.getContext("2d")!;
    ctx.globalCompositeOperation = tool === "erase" ? "destination-out" : "source-over";
    ctx.strokeStyle = ctx.fillStyle = "#000";
    ctx.lineCap = "round";
    ctx.lineWidth = brush * p.k;
    ctx.beginPath();
    if (last) {
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    } else {
      ctx.arc(p.x, p.y, (brush * p.k) / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    render();
    return p;
  }
  const lastP = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-3xl border border-line" style={{ backgroundImage: "linear-gradient(45deg,#eee 25%,transparent 25%,transparent 75%,#eee 75%),linear-gradient(45deg,#eee 25%,transparent 25%,transparent 75%,#eee 75%)", backgroundSize: "20px 20px", backgroundPosition: "0 0,10px 10px", backgroundColor: "#fff" }}>
        <canvas
          ref={viewRef}
          className="mx-auto block max-h-[46vh] w-full touch-none object-contain"
          onPointerDown={(e) => {
            const m = maskRef.current;
            if (!m) return;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            undoRef.current = m.getContext("2d")!.getImageData(0, 0, m.width, m.height);
            setCanUndo(true);
            drawing.current = true;
            lastP.current = stroke(e) ?? null;
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            lastP.current = stroke(e, lastP.current ?? undefined) ?? null;
          }}
          onPointerUp={() => {
            drawing.current = false;
            lastP.current = null;
          }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-full bg-white p-1 text-sm">
        {([
          ["original", "用原图"],
          ["cutout", "用抠图"],
          ["circle", "用圆形裁切"],
        ] as [TrimMode, string][]).map(([k, label]) => (
          <button key={k} onClick={() => setMode(k)} className={`rounded-full py-2 ${mode === k ? "bg-tomato text-white" : "text-ink2"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <button onClick={() => setTool("erase")} className={`flex items-center gap-1 rounded-full px-3 py-2 text-sm ${tool === "erase" ? "bg-ink text-white" : "bg-white"}`}>
          <Eraser className="size-4" /> 橡皮擦
        </button>
        <button onClick={() => setTool("restore")} className={`flex items-center gap-1 rounded-full px-3 py-2 text-sm ${tool === "restore" ? "bg-ink text-white" : "bg-white"}`}>
          <Paintbrush className="size-4" /> 恢复
        </button>
        <button
          disabled={!canUndo}
          onClick={() => {
            const m = maskRef.current;
            if (m && undoRef.current) {
              m.getContext("2d")!.putImageData(undoRef.current, 0, 0);
              undoRef.current = null;
              setCanUndo(false);
              render();
            }
          }}
          className="ml-auto flex items-center gap-1 rounded-full bg-white px-3 py-2 text-sm disabled:opacity-40"
        >
          <Undo2 className="size-4" /> 撤销
        </button>
      </div>
      <label className="flex items-center gap-3 text-sm text-ink2">
        笔刷
        <input type="range" min={8} max={80} value={brush} onChange={(e) => setBrush(Number(e.target.value))} className="flex-1 accent-tomato" />
        <span className="w-8 text-right">{brush}</span>
      </label>
    </div>
  );
});
