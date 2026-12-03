"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Download, ImageIcon, FileText, Loader2, X } from "lucide-react";
import { PageCanvas, type CanvasHandle } from "./page-canvas";
import { useFitWidth } from "./use-fit-width";
import { getOrAutoPage } from "@/lib/journal";
import { saveImage } from "@/lib/export";
import type { JournalPage } from "@/lib/types";
import { useApp } from "@/store/app";
import { PageHeader } from "@/components/common";

export default function ExportView({ periodKey }: { periodKey: string }) {
  const [page, setPage] = useState<JournalPage | null>(null);
  const [wrapRef, width] = useFitWidth<HTMLDivElement>();
  const canvas = useRef<CanvasHandle>(null);
  const [busy, setBusy] = useState<null | "png" | "card">(null);
  const [failed, setFailed] = useState<null | "png" | "card">(null);
  const [preview, setPreview] = useState<string | null>(null);
  const { watermark } = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);

  useEffect(() => {
    getOrAutoPage(periodKey).then(({ page }) => setPage(page));
  }, [periodKey]);

  async function run(kind: "png" | "card") {
    setBusy(kind);
    setFailed(null);
    try {
      // 等图片资源加载
      await new Promise((r) => setTimeout(r, 120));
      const url = await canvas.current!.exportDataUrl({ crop: kind === "card" ? "card" : "full" });
      const name = `kaka-${periodKey}${kind === "card" ? "-card" : ""}.png`;
      const r = await saveImage(url, name);
      if (r === "preview") setPreview(url);
      else if (r === "downloaded") toast("图片已保存");
      else if (r === "shared") toast("分享好啦");
    } catch {
      setFailed(kind);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <PageHeader title="导出这一页" />
      <div ref={wrapRef} className="flex min-h-0 flex-1 items-center justify-center p-3">
        {page && width > 0 && (
          <div className="overflow-hidden rounded-lg shadow-[0_6px_24px_rgba(47,42,38,.15)]">
            <PageCanvas ref={canvas} page={page} width={width} watermark={watermark} />
          </div>
        )}
      </div>
      <div className="safe-bottom space-y-3 border-t border-line bg-white p-4">
        {failed && (
          <div className="flex items-center justify-between rounded-2xl bg-butter/30 px-3 py-2 text-sm">
            刚才没导出来
            <button onClick={() => run(failed)} className="font-medium text-tomato">再试一次</button>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2">
          <ExportBtn icon={<Download className="size-5" />} label="导出 PNG" sub="1080×1920" loading={busy === "png"} disabled={!!busy || !page} onClick={() => run("png")} />
          <ExportBtn icon={<ImageIcon className="size-5" />} label="分享卡" sub="3:4" loading={busy === "card"} disabled={!!busy || !page} onClick={() => run("card")} />
          <ExportBtn icon={<FileText className="size-5" />} label="月册 PDF" sub="即将上线" disabled onClick={() => {}} />
        </div>
        <label className="flex items-center justify-between text-sm text-ink2">
          右下角水印「咔卡 Kaka」
          <input type="checkbox" checked={watermark} onChange={(e) => setSettings({ watermark: e.target.checked })} className="size-5 accent-tomato" />
        </label>
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-6">
          <button aria-label="关闭" onClick={() => setPreview(null)} className="absolute right-4 top-[calc(16px+env(safe-area-inset-top))] grid size-10 place-items-center rounded-full bg-white/20 text-white">
            <X className="size-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="手帐导出图" className="max-h-[78vh] rounded-lg" />
          <p className="text-sm text-white">长按图片保存到相册</p>
        </div>
      )}
    </div>
  );
}

function ExportBtn({ icon, label, sub, loading, disabled, onClick }: { icon: React.ReactNode; label: string; sub: string; loading?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button disabled={disabled} onClick={onClick} className="flex h-20 flex-col items-center justify-center gap-0.5 rounded-2xl bg-cream text-sm disabled:opacity-50">
      {loading ? <Loader2 className="size-5 animate-spin" /> : icon}
      <span className="font-medium">{label}</span>
      <span className="text-[10px] text-ink2">{sub}</span>
    </button>
  );
}
