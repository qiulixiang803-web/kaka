"use client";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { PageCanvas } from "./page-canvas";
import { getOrAutoPage } from "@/lib/journal";
import type { JournalPage } from "@/lib/types";
import { db } from "@/db";
import { useApp } from "@/store/app";

/** 日页只读渲染：编辑过的用保存的画布，否则用当天记录自动排版 */
export default function DayView({ periodKey, width }: { periodKey: string; width: number }) {
  const [page, setPage] = useState<JournalPage | null>(null);
  const watermark = useApp((s) => s.settings.watermark);
  const version = useLiveQuery(async () => {
    const p = await db().journalPages.where("periodKey").equals(periodKey).first();
    const n = await db().entries.where("date").equals(periodKey).count();
    return `${p?.updatedAt ?? 0}-${n}`;
  }, [periodKey]);
  useEffect(() => {
    let alive = true;
    getOrAutoPage(periodKey).then(({ page }) => alive && setPage(page));
    return () => {
      alive = false;
    };
  }, [periodKey, version]);
  if (!page || width <= 0) return <div className="animate-pulse rounded-lg bg-white/60" style={{ width, height: (width * 16) / 9 }} />;
  return <PageCanvas page={page} width={width} watermark={watermark} />;
}
