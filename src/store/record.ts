"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Company, FoodCategory, Meal, Mood, Place } from "@/lib/types";

export type DraftItem = {
  id: string;
  name: string;
  category: FoodCategory;
  emoji: string;
  confidence?: "high" | "medium" | "low";
  bbox?: [number, number, number, number];
  stickerId?: string; // 生成好的贴纸（已写入 stickers 表，但尚未挂到 entry）
};

export type Draft = {
  photoId?: string;
  recognized: boolean;
  items: DraftItem[];
  meal: Meal;
  time: string;
  date: string;
  mood?: Mood;
  company?: Company;
  place?: Place;
  homemade?: boolean;
  note?: string;
  entryId?: string;
};

type S = {
  draft: Draft | null;
  start: (d: Draft) => void;
  patch: (p: Partial<Draft>) => void;
  clear: () => void;
};

export const useRecord = create<S>()(
  persist(
    (set) => ({
      draft: null,
      start: (d) => set({ draft: d }),
      patch: (p) => set((s) => (s.draft ? { draft: { ...s.draft, ...p } } : s)),
      clear: () => set({ draft: null }),
    }),
    { name: "kaka-record", storage: createJSONStorage(() => sessionStorage) },
  ),
);
