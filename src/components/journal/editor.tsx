"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import {
  ChevronLeft, Undo2, Redo2, Sticker as StickerIcon, Type, Ribbon, StickyNote, Image as ImageIcon, Frame as FrameIcon,
  ArrowUp, ArrowDown, ChevronsUp, Copy, Lock, Unlock, Trash2, PencilLine, LayoutTemplate, Share2, Sparkles,
} from "lucide-react";
import { PageCanvas, paperUrl, type CanvasHandle } from "./page-canvas";
import { useFitWidth } from "./use-fit-width";
import type { JournalElement, JournalPage } from "@/lib/types";
import { getOrAutoPage, savePage, renameItemEverywhere, PAGE_W, PAGE_H, FONTS } from "@/lib/journal";
import { db } from "@/db";
import { COLOR_SWATCHES, DECOS, NOTE_COLORS, PAPERS, TAPES, svgUrl } from "@/data/art";
import { TEMPLATES } from "@/data/templates";
import { compressImage } from "@/lib/image";
import { useApp } from "@/store/app";
import { StickerImg } from "@/components/common";
import { NameSheet } from "@/components/name-sheet";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type Panel = null | "stickers" | "text" | "tape" | "note" | "background" | "frame" | "template";
type Snapshot = Pick<JournalPage, "elements" | "background" | "frame">;

export default function JournalEditor({ periodKey }: { periodKey: string }) {
  const router = useRouter();
  const watermark = useApp((s) => s.settings.watermark);
  const [page, setPage] = useState<JournalPage | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [editingText, setEditingText] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [wrapRef, width] = useFitWidth<HTMLDivElement>();
  const canvasRef = useRef<CanvasHandle>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<JournalPage | null>(null);
  const dirty = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getOrAutoPage(periodKey).then(({ page }) => {
      setPage(page);
      latest.current = page;
    });
  }, [periodKey]);

  const flush = useCallback(async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (dirty.current && latest.current) {
      dirty.current = false;
      await savePage(latest.current);
    }
  }, []);

  // 离开页面前写入
  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
      void flush();
    };
  }, [flush]);

  /** 所有修改都走这里：记录历史 + 1 秒防抖自动保存 */
  const commit = useCallback((fn: (p: JournalPage) => JournalPage, record = true) => {
    const prev = latest.current;
    if (!prev) return;
    const next = fn(prev);
    if (record) {
      setPast((h) => [...h.slice(-49), { elements: prev.elements, background: prev.background, frame: prev.frame }]);
      setFuture([]);
    }
    latest.current = next;
    setPage(next);
    dirty.current = true;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void flush(), 1000);
  }, [flush]);

  const undo = () => {
    if (!page || !past.length) return;
    const prev = past[past.length - 1];
    setPast(past.slice(0, -1));
    setFuture((f) => [{ elements: page.elements, background: page.background, frame: page.frame }, ...f]);
    commit((p) => ({ ...p, ...prev }), false);
    setSelected(null);
  };
  const redo = () => {
    if (!page || !future.length) return;
    const nxt = future[0];
    setFuture(future.slice(1));
    setPast((h) => [...h, { elements: page.elements, background: page.background, frame: page.frame }]);
    commit((p) => ({ ...p, ...nxt }), false);
    setSelected(null);
  };

  const maxZ = () => page?.elements.reduce((m, e) => Math.max(m, e.zIndex), 0) ?? 0;
  const addElement = (el: Omit<JournalElement, "id" | "zIndex" | "x" | "y" | "scale" | "rotation"> & Partial<JournalElement>, drop = false) => {
    const id = nanoid();
    const z = maxZ() + 1;
    const full: JournalElement = { x: PAGE_W / 2 + (Math.random() * 120 - 60), y: PAGE_H / 2 + (Math.random() * 120 - 60), scale: 1, rotation: Math.round(Math.random() * 12 - 6), ...el, id, zIndex: z } as JournalElement;
    commit((p) => ({ ...p, elements: [...p.elements, full] }));
    setSelected(id);
    if (drop) setDropId(id);
    setPanel(null);
    return full;
  };

  const sel = page?.elements.find((e) => e.id === selected) ?? null;
  const patchEl = (id: string, patch: Partial<JournalElement>) => commit((p) => ({ ...p, elements: p.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  function reorder(kind: "up" | "down" | "top") {
    if (!sel || !page) return;
    const list = [...page.elements].sort((a, b) => a.zIndex - b.zIndex);
    const i = list.findIndex((e) => e.id === sel.id);
    if (kind === "top") list.push(list.splice(i, 1)[0]);
    else if (kind === "up" && i < list.length - 1) [list[i], list[i + 1]] = [list[i + 1], list[i]];
    else if (kind === "down" && i > 0) [list[i], list[i - 1]] = [list[i - 1], list[i]];
    const zmap = new Map(list.map((e, idx) => [e.id, idx + 1]));
    commit((p) => ({ ...p, elements: p.elements.map((e) => ({ ...e, zIndex: zmap.get(e.id)! })) }));
  }

  // 改名：贴纸 → 找到同一食物的名字标签
  const renameTarget = (() => {
    if (!sel || !page) return null;
    if (sel.type === "label" || sel.type === "text" || sel.type === "note") return sel;
    if (sel.type === "sticker" && sel.linkedEntryItemId) return page.elements.find((e) => e.type === "label" && e.linkedEntryItemId === sel.linkedEntryItemId) ?? sel;
    return null;
  })();
  const textTarget = page?.elements.find((e) => e.id === editingText) ?? null;

  async function applyText(v: string) {
    const t = textTarget;
    setEditingText(null);
    if (!t || !page) return;
    const linked = t.linkedEntryItemId as string | undefined;
    if (t.type === "sticker" && linked) {
      // 贴纸没有标签时补一个
      addElement({ type: "label", text: v, fontFamily: "hand", fontSize: 44, color: "#2F2A26", linkedEntryItemId: linked, x: t.x - 90, y: t.y + 150, rotation: 0 });
    } else {
      patchEl(t.id, { text: v });
    }
    if (linked) {
      await renameItemEverywhere(linked, v);
      toast(`改好了，今日时间轴也变成「${v}」了`);
    }
  }

  async function exportNow() {
    await flush();
    router.push(`/journal/${periodKey}/export`);
  }

  if (!page) return <div className="grid h-dvh place-items-center text-ink2">正在翻开手帐…</div>;

  return (
    <div className="flex h-full flex-col bg-[#EFE6DA]">
      <header className="safe-top flex h-[calc(48px+env(safe-area-inset-top))] items-center gap-1 bg-cream px-2">
        <button aria-label="返回" onClick={async () => { await flush(); router.push("/journal"); }} className="grid size-9 place-items-center rounded-full">
          <ChevronLeft className="size-6" />
        </button>
        <div className="flex-1 truncate text-sm font-medium">{periodKey}</div>
        <button aria-label="撤销" disabled={!past.length} onClick={undo} className="grid size-9 place-items-center rounded-full disabled:opacity-30"><Undo2 className="size-5" /></button>
        <button aria-label="重做" disabled={!future.length} onClick={redo} className="grid size-9 place-items-center rounded-full disabled:opacity-30"><Redo2 className="size-5" /></button>
        <button onClick={() => setPanel("template")} className="flex h-9 items-center gap-1 rounded-full px-2 text-sm"><LayoutTemplate className="size-4" />模板</button>
        <button onClick={exportNow} className="flex h-9 items-center gap-1 rounded-full bg-tomato px-3 text-sm text-white"><Share2 className="size-4" />导出</button>
      </header>

      <div ref={wrapRef} className="relative flex min-h-0 flex-1 items-center justify-center p-2">
        {width > 0 && (
          <div className="overflow-hidden rounded-lg shadow-[0_6px_24px_rgba(47,42,38,.15)]">
            <PageCanvas
              ref={canvasRef}
              page={page}
              width={width}
              editable
              selectedId={selected}
              onSelect={setSelected}
              onChangeElement={patchEl}
              onEditText={(id) => setEditingText(id)}
              dropId={dropId}
              watermark={watermark}
            />
          </div>
        )}
        {sel && (
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-around rounded-full bg-white/95 px-1 py-1 shadow-lg">
            <OpBtn label="上移" onClick={() => reorder("up")} icon={<ArrowUp className="size-4" />} />
            <OpBtn label="下移" onClick={() => reorder("down")} icon={<ArrowDown className="size-4" />} />
            <OpBtn label="置顶" onClick={() => reorder("top")} icon={<ChevronsUp className="size-4" />} />
            <OpBtn
              label="复制"
              onClick={() => {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { id, zIndex, linkedEntryItemId, ...rest } = sel;
                addElement({ ...rest, x: sel.x + 60, y: sel.y + 60 } as JournalElement);
              }}
              icon={<Copy className="size-4" />}
            />
            <OpBtn label={sel.locked ? "解锁" : "锁定"} onClick={() => patchEl(sel.id, { locked: !sel.locked })} icon={sel.locked ? <Unlock className="size-4" /> : <Lock className="size-4" />} />
            {renameTarget && <OpBtn label={sel.type === "note" || sel.type === "text" ? "改字" : "改名"} onClick={() => setEditingText(renameTarget.id)} icon={<PencilLine className="size-4" />} />}
            <OpBtn label="删除" onClick={() => { commit((p) => ({ ...p, elements: p.elements.filter((e) => e.id !== sel.id) })); setSelected(null); }} icon={<Trash2 className="size-4" />} />
          </div>
        )}
      </div>

      {sel && (sel.type === "text" || sel.type === "label") && (
        <div className="flex items-center gap-2 overflow-x-auto bg-white px-3 py-2 no-scrollbar">
          {FONTS.map((f) => (
            <button key={f.id} onClick={() => patchEl(sel.id, { fontFamily: f.id })} className={`shrink-0 rounded-full border px-3 py-1 text-sm ${sel.fontFamily === f.id ? "border-tomato text-tomato" : "border-line"}`} style={{ fontFamily: f.css }}>{f.name}</button>
          ))}
          {["#2F2A26", "#F2705B", "#8FBF9F", "#B9A7E0", "#E8A062", "#FFFFFF"].map((c) => (
            <button key={c} aria-label={c} onClick={() => patchEl(sel.id, { color: c })} className={`size-6 shrink-0 rounded-full border ${sel.color === c ? "ring-2 ring-tomato" : "border-line"}`} style={{ background: c }} />
          ))}
          <button onClick={() => patchEl(sel.id, { fontSize: Math.min(140, (sel.fontSize ?? 48) + 8) })} className="shrink-0 rounded-full border border-line px-2 text-sm">A+</button>
          <button onClick={() => patchEl(sel.id, { fontSize: Math.max(24, (sel.fontSize ?? 48) - 8) })} className="shrink-0 rounded-full border border-line px-2 text-sm">A-</button>
        </div>
      )}

      <nav className="safe-bottom grid grid-cols-6 border-t border-line bg-white">
        {([
          ["stickers", "贴纸", StickerIcon],
          ["text", "文字", Type],
          ["tape", "胶带", Ribbon],
          ["note", "便签", StickyNote],
          ["background", "背景", ImageIcon],
          ["frame", "边框", FrameIcon],
        ] as const).map(([k, label, Icon]) => (
          <button key={k} onClick={() => setPanel(k)} className="flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] text-ink">
            <Icon className="size-5" />
            {label}
          </button>
        ))}
      </nav>

      <Sheet open={!!panel} onOpenChange={(o) => !o && setPanel(null)}>
        <SheetContent side="bottom" className="mx-auto max-h-[60dvh] max-w-[390px] overflow-y-auto rounded-t-3xl pb-[calc(16px+env(safe-area-inset-bottom))]">
          <SheetHeader>
            <SheetTitle>{{ stickers: "贴纸抽屉", text: "加文字", tape: "胶带", note: "便签", background: "背景", frame: "边框", template: "模板" }[panel ?? "stickers"]}</SheetTitle>
          </SheetHeader>
          <div className="px-4">
            {panel === "stickers" && <StickerDrawer onPick={(id, name, itemId) => addElement({ type: "sticker", stickerId: id, linkedEntryItemId: itemId, scale: 0.85, _name: name }, true)} onDeco={(decoId) => addElement({ type: "deco", decoId, scale: 0.8 }, true)} />}
            {panel === "text" && (
              <div className="grid grid-cols-3 gap-2">
                {FONTS.map((f) => (
                  <button key={f.id} onClick={() => { const el = addElement({ type: "text", text: "今天的一句话", fontFamily: f.id, fontSize: 56, color: "#2F2A26", align: "left", rotation: 0 }); setEditingText(el.id); }} className="h-16 rounded-2xl border border-line text-lg" style={{ fontFamily: f.css }}>
                    {f.name}
                  </button>
                ))}
              </div>
            )}
            {panel === "tape" && (
              <div className="grid grid-cols-2 gap-3">
                {TAPES.map((t) => (
                  <button key={t.id} onClick={() => addElement({ type: "tape", tapeStyle: t.id, scale: 0.9 })} className="rounded-xl bg-cream p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={svgUrl(t.svg)} alt={t.name} className="h-8 w-full object-contain" />
                    <div className="mt-1 text-xs text-ink2">{t.name}</div>
                  </button>
                ))}
              </div>
            )}
            {panel === "note" && (
              <div className="flex gap-3">
                {NOTE_COLORS.map((c) => (
                  <button key={c} aria-label="便签" onClick={() => { const el = addElement({ type: "note", noteColor: c, text: "", scale: 0.9 }); setEditingText(el.id); }} className="size-14 rounded-lg shadow" style={{ background: c }} />
                ))}
              </div>
            )}
            {panel === "frame" && (
              <div className="grid grid-cols-4 gap-2">
                {([["none", "无"], ["stitch", "缝线"], ["polaroid", "拍立得"], ["tape-corner", "四角胶带"]] as const).map(([k, n]) => (
                  <button key={k} onClick={() => commit((p) => ({ ...p, frame: k }))} className={`h-16 rounded-2xl border text-sm ${page.frame === k ? "border-tomato text-tomato" : "border-line"}`}>{n}</button>
                ))}
              </div>
            )}
            {panel === "template" && (
              <div className="grid grid-cols-3 gap-2">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      let z = maxZ();
                      // 模板装饰放在最底层之上、贴纸之下：zIndex 取负值
                      const decos = t.elements.map((e) => ({ ...e, id: nanoid(), zIndex: -(++z) } as JournalElement));
                      commit((p) => ({ ...p, background: t.background, frame: t.frame, elements: [...p.elements, ...decos] }));
                      setPanel(null);
                      toast(`换上「${t.name}」啦，贴纸都还在`);
                    }}
                    className="flex h-20 flex-col items-center justify-center rounded-2xl border border-line"
                  >
                    <span className="text-2xl">{t.emoji}</span>
                    <span className="text-xs">{t.name}</span>
                  </button>
                ))}
              </div>
            )}
            {panel === "background" && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {PAPERS.map((p) => (
                    <button key={p.id} onClick={() => commit((pg) => ({ ...pg, background: { type: "paper", value: p.id } }))} className={`overflow-hidden rounded-xl border-2 ${page.background.type === "paper" && page.background.value === p.id ? "border-tomato" : "border-transparent"}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={paperUrl(p.id)} alt={p.name} className="h-16 w-full object-cover object-top" />
                      <div className="bg-white py-1 text-xs">{p.name}</div>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_SWATCHES.map((c) => (
                    <button key={c} aria-label={c} onClick={() => commit((pg) => ({ ...pg, background: { type: "color", value: c } }))} className={`size-8 rounded-full border ${page.background.type === "color" && page.background.value === c ? "ring-2 ring-tomato" : "border-line"}`} style={{ background: c }} />
                  ))}
                  <label className="flex items-center gap-1 text-xs text-ink2">
                    自定义
                    <input type="color" defaultValue="#FFF9F2" onChange={(e) => commit((pg) => ({ ...pg, background: { type: "color", value: e.target.value } }), false)} className="size-8 rounded-full" />
                  </label>
                </div>
                <div className="space-y-2">
                  <button onClick={() => fileRef.current?.click()} className="h-11 w-full rounded-full border border-dashed border-line text-sm">上传自己的图片</button>
                  {page.background.type === "image" && (
                    <label className="flex items-center gap-3 text-sm text-ink2">
                      透明度
                      <input type="range" min={0.2} max={1} step={0.05} value={page.background.opacity ?? 1} onChange={(e) => commit((pg) => ({ ...pg, background: { ...pg.background, opacity: Number(e.target.value) } }), false)} className="flex-1 accent-tomato" />
                    </label>
                  )}
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const blob = await compressImage(f);
            const id = nanoid();
            await db().images.put({ id, blob, createdAt: Date.now() });
            commit((pg) => ({ ...pg, background: { type: "image", value: id, opacity: 0.9 } }));
          } catch {
            toast("这张图没读出来，换一张试试");
          }
          e.target.value = "";
        }}
      />

      <NameSheet
        open={!!textTarget}
        title={textTarget?.type === "label" || textTarget?.type === "sticker" ? "改食物名字" : "写点什么"}
        initial={textTarget?.type === "sticker" ? "" : (textTarget?.text as string) ?? ""}
        suggestions={textTarget?.type === "label" || textTarget?.type === "sticker"}
        onClose={() => setEditingText(null)}
        onSubmit={applyText}
      />
    </div>
  );
}

function OpBtn({ label, icon, onClick }: { label: string; icon: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center px-1.5 py-0.5 text-[10px] text-ink">
      {icon}
      {label}
    </button>
  );
}

function StickerDrawer({ onPick, onDeco }: { onPick: (id: string, name: string, itemId?: string) => void; onDeco: (id: string) => void }) {
  const stickers = useLiveQuery(() => db().stickers.orderBy("createdAt").reverse().toArray(), []);
  const [tab, setTab] = useState<"food" | "deco">("food");
  return (
    <div>
      <div className="mb-3 flex gap-2">
        <button onClick={() => setTab("food")} className={`rounded-full px-3 py-1 text-sm ${tab === "food" ? "bg-ink text-white" : "bg-cream"}`}>食物贴纸</button>
        <button onClick={() => setTab("deco")} className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm ${tab === "deco" ? "bg-ink text-white" : "bg-cream"}`}><Sparkles className="size-3.5" />装饰</button>
      </div>
      {tab === "food" ? (
        stickers && stickers.length ? (
          <div className="grid grid-cols-4 gap-2">
            {stickers.map((s) => (
              <button key={s.id} onClick={() => onPick(s.id, s.name, s.entryItemId)} className="flex flex-col items-center rounded-xl bg-cream p-1">
                <StickerImg id={s.id} size={64} />
                <span className="w-full truncate text-center text-[11px]">{s.name}</span>
                <span className="text-[10px] text-ink2">{s.date.slice(5)}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-ink2">还没有贴纸，先去拍一餐吧</p>
        )
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {DECOS.map((d) => (
            <button key={d.id} onClick={() => onDeco(d.id)} className="rounded-xl bg-cream p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={svgUrl(d.svg)} alt={d.name} className="aspect-square w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

