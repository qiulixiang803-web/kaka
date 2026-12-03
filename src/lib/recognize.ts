"use client";
import { FOODS } from "@/data/foods";
import type { RecognizedItem } from "./types";
import { blobToDataUrl } from "./image";
import { fetchStatus } from "./status";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function mockRecognize(): Promise<RecognizedItem[]> {
  await sleep(800 + Math.random() * 700);
  const n = 2 + Math.floor(Math.random() * 3);
  const pool = [...FOODS].sort(() => Math.random() - 0.5).slice(0, n);
  const conf: RecognizedItem["confidence"][] = ["high", "medium", "low"];
  return pool.map((f, i) => ({ name: f.name, category: f.category, confidence: conf[Math.min(i, 2)] }));
}

export async function recognizeFood(imageBlob: Blob): Promise<RecognizedItem[]> {
  const status = await fetchStatus();
  if (status.vision) {
    try {
      const image = await blobToDataUrl(imageBlob);
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 10000);
      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      const data = await res.json();
      if (!data.fallback && Array.isArray(data.items)) return data.items as RecognizedItem[];
    } catch {
      /* 降级到 mock */
    }
  }
  return mockRecognize();
}

export const CONFIDENCE_LABEL = { high: "很像", medium: "可能是", low: "猜的" } as const;
