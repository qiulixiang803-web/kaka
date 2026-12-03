"use client";
import { use } from "react";
import dynamic from "next/dynamic";

const ExportView = dynamic(() => import("@/components/journal/export-view"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-ink2">正在准备导出…</div>,
});

export default function Page({ params }: { params: Promise<{ periodKey: string }> }) {
  const { periodKey } = use(params);
  return <ExportView periodKey={decodeURIComponent(periodKey)} />;
}
