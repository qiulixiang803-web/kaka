"use client";
import { use } from "react";
import dynamic from "next/dynamic";

const JournalEditor = dynamic(() => import("@/components/journal/editor"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-ink2">正在翻开手帐…</div>,
});

export default function Page({ params }: { params: Promise<{ periodKey: string }> }) {
  const { periodKey } = use(params);
  return <JournalEditor periodKey={decodeURIComponent(periodKey)} />;
}
