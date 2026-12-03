"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Images, PenLine, Loader2 } from "lucide-react";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import { PageHeader } from "@/components/common";
import { compressImage } from "@/lib/image";
import { db } from "@/db";
import { useRecord } from "@/store/record";
import { mealByTime, nowTime, today } from "@/lib/date";

export default function RecordNew() {
  const router = useRouter();
  const start = useRecord((s) => s.start);
  const cam = useRef<HTMLInputElement>(null);
  const album = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const base = () => ({ recognized: false, items: [], meal: mealByTime(), time: nowTime(), date: today() });

  async function onFile(f?: File) {
    if (!f) return;
    setBusy(true);
    try {
      const blob = await compressImage(f);
      const id = nanoid();
      await db().images.put({ id, blob, createdAt: Date.now() });
      start({ ...base(), photoId: id });
      router.push("/record/confirm");
    } catch {
      toast("这张图片没读出来，换一张试试？");
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="记一餐" onBack={() => router.push("/")} />
      <div className="flex flex-1 flex-col gap-4 px-5 pb-10 pt-4">
        <p className="font-hand text-2xl">今天吃了什么？</p>
        <p className="text-sm text-ink2">拍一张就行，剩下的交给咔卡。</p>
        <button disabled={busy} onClick={() => cam.current?.click()} className="card mt-4 flex h-44 flex-col items-center justify-center gap-3 border-2 border-dashed border-tomato/40 active:scale-[.98] transition">
          {busy ? <Loader2 className="size-10 animate-spin text-tomato" /> : <Camera className="size-12 text-tomato" />}
          <span className="text-base font-semibold">{busy ? "正在整理照片…" : "拍照"}</span>
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button disabled={busy} onClick={() => album.current?.click()} className="card flex h-24 flex-col items-center justify-center gap-2 active:scale-[.98]">
            <Images className="size-6 text-matcha" />
            <span className="text-sm">从相册选</span>
          </button>
          <button
            disabled={busy}
            onClick={() => {
              start(base());
              router.push("/record/confirm");
            }}
            className="card flex h-24 flex-col items-center justify-center gap-2 active:scale-[.98]"
          >
            <PenLine className="size-6 text-taro" />
            <span className="text-sm">只写文字</span>
          </button>
        </div>
        <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <input ref={album} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
    </div>
  );
}
