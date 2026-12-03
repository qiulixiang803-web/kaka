"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { db } from "@/db";
import { avatarSvg, svgUrl } from "@/data/art";
import type { Company, Mood, Place } from "@/lib/types";

export function PageHeader({ title, back = true, right, onBack }: { title: string; back?: boolean; right?: React.ReactNode; onBack?: () => void }) {
  const router = useRouter();
  return (
    <header className="safe-top sticky top-0 z-20 bg-cream/90 backdrop-blur">
      <div className="flex h-12 items-center gap-2 px-3">
        {back ? (
          <button aria-label="返回" onClick={onBack ?? (() => router.back())} className="grid size-9 place-items-center rounded-full active:bg-line">
            <ChevronLeft className="size-6" />
          </button>
        ) : (
          <div className="w-2" />
        )}
        <h1 className="flex-1 truncate text-[17px] font-semibold">{title}</h1>
        {right}
      </div>
    </header>
  );
}

export function Avatar({ i, size = 40, dim = false, className = "" }: { i: number; size?: number; dim?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={svgUrl(avatarSvg(i))} alt="" width={size} height={size} className={`rounded-full ${dim ? "opacity-35 grayscale" : ""} ${className}`} style={{ width: size, height: size }} />
  );
}

const urlCache = new Map<string, string>();
export function useBlobUrl(table: "stickers" | "images", id?: string): string | null {
  const key = id ? `${table}:${id}` : "";
  const [url, setUrl] = useState<string | null>(key ? urlCache.get(key) ?? null : null);
  useEffect(() => {
    if (!id) return;
    if (urlCache.has(key)) {
      setUrl(urlCache.get(key)!);
      return;
    }
    let alive = true;
    db()[table].get(id).then((r) => {
      if (!alive || !r) return;
      const u = URL.createObjectURL(r.blob);
      urlCache.set(key, u);
      setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [table, id, key]);
  return url;
}
export function dropBlobUrl(table: "stickers" | "images", id: string) {
  urlCache.delete(`${table}:${id}`);
}

export function StickerImg({ id, size = 56, className = "", fallback }: { id?: string; size?: number; className?: string; fallback?: string }) {
  const url = useBlobUrl("stickers", id);
  if (!url) return <div className={`grid place-items-center ${className}`} style={{ width: size, height: size, fontSize: size * 0.55 }}>{fallback ?? "🍽️"}</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className={`object-contain ${className}`} style={{ width: size, height: size }} />;
}

export const MOODS: { id: Mood; emoji: string; label: string }[] = [
  { id: "great", emoji: "😋", label: "超满足" },
  { id: "good", emoji: "😊", label: "开心" },
  { id: "ok", emoji: "🙂", label: "还行" },
  { id: "meh", emoji: "😶", label: "一般" },
  { id: "tired", emoji: "🥱", label: "累了" },
];
export const COMPANIES: { id: Company; label: string }[] = [
  { id: "alone", label: "独自" },
  { id: "family", label: "家人" },
  { id: "friends", label: "朋友" },
  { id: "colleagues", label: "同事" },
  { id: "partner", label: "对象" },
];
export const PLACES: { id: Place; label: string }[] = [
  { id: "home", label: "家里" },
  { id: "office", label: "公司" },
  { id: "restaurant", label: "店里" },
  { id: "onroad", label: "路上" },
];

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-full border px-3 py-1.5 text-[13px] transition ${active ? "border-tomato bg-tomato/10 text-tomato" : "border-line bg-white text-ink"}`}>
      {children}
    </button>
  );
}

export function EmptyState({ emoji = "📒", text, action }: { emoji?: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center text-ink2">
      <div className="text-4xl">{emoji}</div>
      <p className="text-sm">{text}</p>
      {action}
    </div>
  );
}

export function PrimaryButton({ className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className={`h-12 rounded-full bg-tomato px-6 text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(242,112,91,.3)] active:scale-[.98] disabled:opacity-50 ${className}`} />;
}
export function GhostButton({ className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className={`h-12 rounded-full border border-line bg-white px-6 text-[15px] font-medium text-ink active:scale-[.98] disabled:opacity-50 ${className}`} />;
}
