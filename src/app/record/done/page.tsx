"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { db } from "@/db";
import type { Entry } from "@/lib/types";
import { StickerImg, PrimaryButton, GhostButton } from "@/components/common";
import { useApp } from "@/store/app";
import { useRecord } from "@/store/record";
import { PERSONAS } from "@/data/personas";
import { recordReply } from "@/lib/chat-engine";

function Done() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get("entry");
  const [entry, setEntry] = useState<Entry | null>(null);
  const persona = useApp((s) => s.persona);
  const clear = useRecord((s) => s.clear);
  const [line, setLine] = useState("");

  useEffect(() => {
    clear();
    if (!id) return;
    db().entries.get(id).then((e) => {
      if (!e) return;
      setEntry(e);
      setLine(recordReply(persona, e));
    });
  }, [id, persona, clear]);

  const p = PERSONAS[persona];

  return (
    <div className="safe-top flex min-h-full flex-col items-center px-6 pb-10 pt-10">
      <p className="font-hand text-2xl">贴好啦！</p>
      <div className="relative mt-6 flex h-72 w-full flex-wrap items-center justify-center gap-2">
        {entry?.items.map((it, i) => (
          <motion.div
            key={it.id}
            initial={{ y: -260, rotate: -20 + i * 15, opacity: 0, scale: 1.2 }}
            animate={{ y: 0, rotate: ((i % 3) - 1) * 6, opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20, delay: i * 0.15 }}
            className="flex flex-col items-center"
          >
            <StickerImg id={it.stickerId} size={entry.items.length > 2 ? 110 : 150} fallback={it.emoji} />
            <span className="font-hand text-lg">{it.name}</span>
          </motion.div>
        ))}
        {entry && entry.items.length === 0 && <div className="font-hand text-xl text-ink2">记下了 ✏️</div>}
      </div>
      {line && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="card mt-4 flex w-full items-start gap-3 p-4">
          <div className="grid size-10 shrink-0 place-items-center rounded-full text-2xl" style={{ background: p.color }}>
            {p.emoji}
          </div>
          <div>
            <div className="text-xs text-ink2">{p.name}</div>
            <p className="text-[15px]">{line}</p>
          </div>
        </motion.div>
      )}
      <div className="mt-auto flex w-full flex-col gap-3 pt-8">
        <PrimaryButton onClick={() => router.replace(`/journal/${entry?.date ?? ""}/edit`)} disabled={!entry}>
          去手帐摆一摆
        </PrimaryButton>
        <Link href="/" replace>
          <GhostButton className="w-full">回到今日</GhostButton>
        </Link>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Done />
    </Suspense>
  );
}
