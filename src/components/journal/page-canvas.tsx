"use client";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Stage, Layer, Rect, Image as KImage, Text, Group, Transformer } from "react-konva";
import type Konva from "konva";
import type { JournalElement, JournalPage } from "@/lib/types";
import { DECOS, PAPERS, TAPES, paperSvg, svgUrl } from "@/data/art";
import { PAGE_H, PAGE_W, STICKER_BASE, fontCss } from "@/lib/journal";
import { db } from "@/db";

// ---------- 图片加载 ----------
const imgCache = new Map<string, HTMLImageElement>();
function useImg(src: string | null | undefined): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(src ? imgCache.get(src) ?? null : null);
  useEffect(() => {
    if (!src) return setImg(null);
    const c = imgCache.get(src);
    if (c && c.complete) return setImg(c);
    const i = new window.Image();
    i.onload = () => {
      imgCache.set(src, i);
      setImg(i);
    };
    i.src = src;
  }, [src]);
  return img;
}

const blobUrlCache = new Map<string, string>();
function useStoredBlobUrl(table: "stickers" | "images", id?: string) {
  const key = id ? `${table}:${id}` : "";
  const [url, setUrl] = useState<string | null>(key ? blobUrlCache.get(key) ?? null : null);
  useEffect(() => {
    if (!id) return;
    if (blobUrlCache.has(key)) return setUrl(blobUrlCache.get(key)!);
    let alive = true;
    db()[table].get(id).then((r) => {
      if (!r || !alive) return;
      const u = URL.createObjectURL(r.blob);
      blobUrlCache.set(key, u);
      setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [table, id, key]);
  return url;
}

const paperUrlCache = new Map<string, string>();
export function paperUrl(id: string) {
  if (!paperUrlCache.has(id)) paperUrlCache.set(id, svgUrl(paperSvg(id)));
  return paperUrlCache.get(id)!;
}
const tapeUrl = (id?: string) => svgUrl((TAPES.find((t) => t.id === id) ?? TAPES[0]).svg);
const decoUrl = (id?: string) => svgUrl((DECOS.find((t) => t.id === id) ?? DECOS[0]).svg);

// ---------- 对外接口 ----------
export type CanvasHandle = {
  stage: () => Konva.Stage | null;
  exportDataUrl: (opts?: { crop?: "full" | "card"; mime?: string }) => Promise<string>;
};

type Props = {
  page: JournalPage;
  width: number;
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onChangeElement?: (id: string, patch: Partial<JournalElement>) => void;
  onEditText?: (id: string) => void;
  dropId?: string | null;
  watermark?: boolean;
};

export const PageCanvas = forwardRef<CanvasHandle, Props>(function PageCanvas(
  { page, width, editable = false, selectedId, onSelect, onChangeElement, onEditText, dropId, watermark },
  ref,
) {
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const k = width / PAGE_W;
  const height = PAGE_H * k;
  const [, setFontTick] = useState(0);

  // 手写字体加载后重绘
  useEffect(() => {
    const texts = page.elements.map((e) => e.text ?? "").join("") + "咔卡Kaka";
    if (typeof document === "undefined" || !document.fonts) return;
    document.fonts.load(`48px "LXGW WenKai"`, texts).then(() => setFontTick((t) => t + 1)).catch(() => {});
  }, [page.elements]);

  const sorted = useMemo(() => [...page.elements].sort((a, b) => a.zIndex - b.zIndex), [page.elements]);

  useEffect(() => {
    const tr = trRef.current;
    const st = stageRef.current;
    if (!tr || !st) return;
    const el = page.elements.find((e) => e.id === selectedId);
    const node = selectedId && el && !el.locked ? st.findOne((n: Konva.Node) => n.id() === selectedId) : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selectedId, page.elements]);

  useImperativeHandle(ref, () => ({
    stage: () => stageRef.current,
    exportDataUrl: async ({ crop = "full", mime = "image/png" } = {}) => {
      const st = stageRef.current!;
      const texts = page.elements.map((e) => e.text ?? "").join("") + "咔卡Kaka";
      try {
        await document.fonts.load(`48px "LXGW WenKai"`, texts);
      } catch {
        /* 降级字体 */
      }
      await document.fonts.ready;
      const tr = trRef.current;
      const prev = tr?.nodes() ?? [];
      tr?.nodes([]);
      tr?.visible(false);
      st.batchDraw();
      const pixelRatio = PAGE_W / width;
      const area = crop === "card" ? { x: 0, y: ((PAGE_H - 1440) / 2) * k, width, height: 1440 * k } : { x: 0, y: 0, width, height };
      const url = st.toDataURL({ ...area, pixelRatio, mimeType: mime });
      tr?.visible(true);
      tr?.nodes(prev);
      st.batchDraw();
      return url;
    },
  }));

  return (
    <Stage
      ref={stageRef}
      width={width}
      height={height}
      scaleX={k}
      scaleY={k}
      onMouseDown={(e) => editable && e.target === e.target.getStage() && onSelect?.(null)}
      onTouchStart={(e) => editable && e.target === e.target.getStage() && onSelect?.(null)}
      style={{ touchAction: editable ? "none" : "auto" }}
    >
      <Layer listening={editable}>
        <Background page={page} onTap={() => onSelect?.(null)} />
        {sorted.map((el) => (
          <ElementNode
            key={el.id}
            el={el}
            editable={editable}
            drop={dropId === el.id}
            onSelect={() => onSelect?.(el.id)}
            onChange={(p) => onChangeElement?.(el.id, p)}
            onEditText={() => onEditText?.(el.id)}
          />
        ))}
        <Frame frame={page.frame} />
        {watermark && <Text x={PAGE_W - 260} y={PAGE_H - 70} text="咔卡 Kaka" fontSize={34} fontFamily={fontCss("hand")} fill="#2F2A26" opacity={0.18} listening={false} />}
        {editable && (
          <Transformer
            ref={trRef}
            rotateEnabled
            keepRatio
            enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]}
            anchorSize={22}
            anchorCornerRadius={11}
            anchorStroke="#F2705B"
            borderStroke="#F2705B"
            borderDash={[8, 6]}
            rotateAnchorOffset={50}
            boundBoxFunc={(o, n) => (Math.abs(n.width) < 40 || Math.abs(n.height) < 20 ? o : n)}
          />
        )}
      </Layer>
    </Stage>
  );
});

function Background({ page, onTap }: { page: JournalPage; onTap: () => void }) {
  const bg = page.background;
  const paper = useImg(bg.type === "paper" ? paperUrl(bg.value) : null);
  const userUrl = useStoredBlobUrl("images", bg.type === "image" ? bg.value : undefined);
  const user = useImg(userUrl);
  const base = bg.type === "color" ? bg.value : bg.type === "paper" ? PAPERS.find((p) => p.id === bg.value)?.base ?? "#FFF9F2" : "#FFF9F2";
  let cover: { x: number; y: number; w: number; h: number } | null = null;
  if (user) {
    const s = Math.max(PAGE_W / user.width, PAGE_H / user.height);
    cover = { w: user.width * s, h: user.height * s, x: (PAGE_W - user.width * s) / 2, y: (PAGE_H - user.height * s) / 2 };
  }
  return (
    <Group onClick={onTap} onTap={onTap}>
      <Rect width={PAGE_W} height={PAGE_H} fill={base} />
      {paper && <KImage image={paper} width={PAGE_W} height={PAGE_H} />}
      {user && cover && <KImage image={user} x={cover.x} y={cover.y} width={cover.w} height={cover.h} opacity={bg.opacity ?? 1} />}
    </Group>
  );
}

function Frame({ frame }: { frame: JournalPage["frame"] }) {
  const tape = useImg(frame === "tape-corner" ? tapeUrl("kraft") : null);
  if (frame === "stitch")
    return <Rect x={44} y={44} width={PAGE_W - 88} height={PAGE_H - 88} cornerRadius={36} stroke="#F2705B" strokeWidth={6} dash={[22, 16]} listening={false} />;
  if (frame === "polaroid")
    return (
      <Group listening={false}>
        <Rect x={0} y={0} width={PAGE_W} height={56} fill="#fff" />
        <Rect x={0} y={0} width={56} height={PAGE_H} fill="#fff" />
        <Rect x={PAGE_W - 56} y={0} width={56} height={PAGE_H} fill="#fff" />
        <Rect x={0} y={PAGE_H - 200} width={PAGE_W} height={200} fill="#fff" />
        <Rect x={56} y={56} width={PAGE_W - 112} height={PAGE_H - 256} stroke="#F0E7DA" strokeWidth={3} />
      </Group>
    );
  if (frame === "tape-corner" && tape)
    return (
      <Group listening={false} opacity={0.9}>
        {[
          [70, 60, -40],
          [PAGE_W - 70, 60, 40],
          [70, PAGE_H - 60, 40],
          [PAGE_W - 70, PAGE_H - 60, -40],
        ].map(([x, y, r], i) => (
          <KImage key={i} image={tape} x={x} y={y} width={240} height={60} offsetX={120} offsetY={30} rotation={r} />
        ))}
      </Group>
    );
  return null;
}

type NodeProps = { el: JournalElement; editable: boolean; drop: boolean; onSelect: () => void; onChange: (p: Partial<JournalElement>) => void; onEditText: () => void };

function ElementNode({ el, editable, drop, onSelect, onChange, onEditText }: NodeProps) {
  const ref = useRef<Konva.Group>(null);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stickerUrl = useStoredBlobUrl("stickers", el.type === "sticker" ? el.stickerId : undefined);
  const img = useImg(el.type === "sticker" ? stickerUrl : el.type === "tape" ? tapeUrl(el.tapeStyle) : el.type === "deco" ? decoUrl(el.decoId) : null);

  useEffect(() => {
    if (!drop || !ref.current) return;
    const n = ref.current;
    const y = n.y();
    n.y(y - 500);
    n.scale({ x: el.scale * 1.3, y: el.scale * 1.3 });
    n.opacity(0);
    // spring 落下（stiffness 260 / damping 20 近似）
    n.to({ y, opacity: 1, scaleX: el.scale, scaleY: el.scale, duration: 0.55, easing: (t: number, b: number, c: number, d: number) => {
      const x = t / d;
      return b + c * (1 - Math.exp(-6.5 * x) * Math.cos(11.5 * x));
    } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drop, img]);

  let w = 100, h = 100;
  let body: React.ReactNode = null;
  const isText = el.type === "label" || el.type === "text";

  if (el.type === "sticker") {
    w = STICKER_BASE;
    h = img ? (STICKER_BASE * img.height) / img.width : STICKER_BASE;
    body = img ? <KImage image={img} width={w} height={h} /> : <Rect width={w} height={h} fill="#fff" opacity={0.6} cornerRadius={40} />;
  } else if (el.type === "tape") {
    w = 400;
    h = 90;
    body = img && <KImage image={img} width={w} height={h} />;
  } else if (el.type === "deco") {
    w = h = 200;
    body = img && <KImage image={img} width={w} height={h} />;
  } else if (el.type === "note") {
    w = 380;
    h = 300;
    body = (
      <>
        <Rect width={w} height={h} fill={el.noteColor ?? "#FFF1A8"} cornerRadius={[6, 6, 40, 6]} shadowColor="#2F2A26" shadowOpacity={0.16} shadowBlur={18} shadowOffsetY={8} shadowOffsetX={6} />
        <Rect x={w - 60} y={h - 60} width={60} height={60} fill="#fff" opacity={0.35} cornerRadius={[0, 0, 40, 0]} />
        <Text x={28} y={30} width={w - 56} height={h - 60} text={el.text || "写点什么…"} fontSize={44} lineHeight={1.35} fontFamily={fontCss("hand")} fill="#2F2A26" opacity={el.text ? 1 : 0.4} />
      </>
    );
  }

  const handlers = editable
    ? {
        draggable: !el.locked,
        onMouseDown: onSelect,
        onTouchStart: () => {
          onSelect();
          if (isText || el.type === "note") press.current = setTimeout(onEditText, 550);
        },
        onTouchMove: () => press.current && clearTimeout(press.current),
        onTouchEnd: () => press.current && clearTimeout(press.current),
        onDblClick: isText || el.type === "note" ? onEditText : undefined,
        onDblTap: isText || el.type === "note" ? onEditText : undefined,
        onDragStart: () => press.current && clearTimeout(press.current),
        onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => onChange({ x: Math.round(e.target.x()), y: Math.round(e.target.y()) }),
        onTransformEnd: () => {
          const n = ref.current!;
          onChange({ x: Math.round(n.x()), y: Math.round(n.y()), rotation: Math.round(n.rotation() * 10) / 10, scale: Math.round(n.scaleX() * 1000) / 1000 });
        },
      }
    : {};

  if (isText) {
    return (
      <Group ref={ref} id={el.id} x={el.x} y={el.y} rotation={el.rotation} scaleX={el.scale} scaleY={el.scale} {...handlers}>
        {el.type === "label" && <Rect x={-14} y={-6} width={Math.max(120, [...(el.text ?? "")].length * (el.fontSize ?? 44) + 28)} height={(el.fontSize ?? 44) + 22} fill="#fff" opacity={0.75} cornerRadius={14} />}
        <Text text={el.text || " "} fontSize={el.fontSize ?? 48} fontFamily={fontCss(el.fontFamily)} fill={el.color ?? "#2F2A26"} align={el.align ?? "left"} padding={4} />
      </Group>
    );
  }

  return (
    <Group ref={ref} id={el.id} x={el.x} y={el.y} offsetX={w / 2} offsetY={h / 2} rotation={el.rotation} scaleX={el.scale} scaleY={el.scale} {...handlers}>
      {body}
    </Group>
  );
}
