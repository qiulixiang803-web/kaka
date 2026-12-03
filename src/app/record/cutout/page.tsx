"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import { PageHeader, PrimaryButton, GhostButton } from "@/components/common";
import { TrimEditor, type TrimHandle } from "@/components/record/trim-editor";
import { useRecord } from "@/store/record";
import { db } from "@/db";
import { makeCutout, type CutoutMethod } from "@/lib/cutout";
import { cropByBBox } from "@/lib/image";
import { makeSticker } from "@/lib/sticker";
import { commitDraft } from "@/lib/records";

type Work = { source: Blob; cutout: Blob; method: CutoutMethod };

export default function Cutout() {
  const router = useRouter();
  const { draft, patch } = useRecord();
  const [idx, setIdx] = useState(0);
  const [work, setWork] = useState<Work | null>(null);
  const [progress, setProgress] = useState<{ p: number; first: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const trim = useRef<TrimHandle>(null);
  const items = draft?.items ?? [];
  const item = items[idx];

  useEffect(() => {
    if (!draft?.photoId) {
      router.replace("/record/new");
      return;
    }
    if (!item) return;
    let alive = true;
    setWork(null);
    setProgress(null);
    (async () => {
      const photo = await db().images.get(draft.photoId!);
      if (!photo) return;
      const source = item.bbox ? await cropByBBox(photo.blob, item.bbox, 0.1).catch(() => photo.blob) : photo.blob;
      const res = await makeCutout(source, undefined, { onProgress: (p, first) => alive && setProgress({ p, first }) });
      if (!alive) return;
      if (res.method === "fallback") toast("抠图没成功，先帮你裁成圆角贴纸啦");
      setWork({ source, cutout: res.blob, method: res.method });
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, draft?.photoId]);

  if (!draft || !item) return null;

  async function finishItem(skip = false) {
    if (!draft || !work) return;
    setSaving(true);
    try {
      let stickerId: string | undefined;
      if (!skip) {
        const png = await trim.current!.exportPng();
        const blob = await makeSticker(png);
        stickerId = nanoid();
        await db().stickers.put({ id: stickerId, blob, name: item.name, entryItemId: item.id, date: draft.date, method: work.method, createdAt: Date.now() });
      }
      const nextItems = draft.items.map((x, i) => (i === idx ? { ...x, stickerId } : x));
      patch({ items: nextItems });
      if (idx + 1 < draft.items.length) {
        setIdx(idx + 1);
        setSaving(false);
      } else {
        const e = await commitDraft({ ...draft, items: nextItems });
        router.replace(`/record/done?entry=${e.id}`);
      }
    } catch {
      toast("贴纸没做好，再试一次");
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title={`做贴纸 ${idx + 1}/${items.length}`} />
      <div className="flex-1 space-y-4 px-4 pb-32">
        <p className="font-hand text-xl">「{item.name}」</p>
        {!work ? (
          <div className="card flex h-72 flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="text-5xl animate-bounce">✂️</div>
            <p className="text-sm text-ink2">{progress?.first ? "第一次要准备一下抠图工具，稍等一会儿" : "正在把它剪下来…"}</p>
            {progress && progress.p > 0 && progress.p < 1 && (
              <div className="h-2 w-48 overflow-hidden rounded-full bg-line">
                <div className="h-full bg-tomato transition-all" style={{ width: `${Math.round(progress.p * 100)}%` }} />
              </div>
            )}
          </div>
        ) : (
          <TrimEditor key={idx} ref={trim} source={work.source} cutout={work.cutout} cutoutIsShape={work.method === "fallback"} />
        )}
        <p className="text-xs text-ink2">用手指涂抹可以擦掉多余的背景；「恢复」可以涂回来。</p>
      </div>
      <div className="safe-bottom sticky bottom-0 flex gap-3 border-t border-line bg-white/95 p-4 backdrop-blur">
        <GhostButton disabled={!work || saving} onClick={() => finishItem(true)}>
          用 emoji
        </GhostButton>
        <PrimaryButton className="flex-1" disabled={!work || saving} onClick={() => finishItem()}>
          {saving ? "正在做贴纸…" : idx + 1 < items.length ? "好了，下一个" : "好了，贴上去"}
        </PrimaryButton>
      </div>
    </div>
  );
}
