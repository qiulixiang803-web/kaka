"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { nanoid } from "nanoid";
import type { ChatMessage, Goal, PersonaId, Team, WeightRecord } from "@/lib/types";
import { seedGoals, seedTeam, seedWeights } from "@/db/seed";
import { today } from "@/lib/date";

export type Weather = "sunny" | "cloudy" | "rainy" | "snowy" | "windy";

type Settings = {
  watermark: boolean;
  weightEnabled: boolean;
  notifyMeal: boolean;
  notifyTeam: boolean;
  confetti: boolean;
  shareProfile: boolean;
};

type State = {
  hydrated: boolean;
  onboarded: boolean;
  nickname: string;
  avatar: number;
  persona: PersonaId;
  weather: { date: string; value: Weather } | null;
  settings: Settings;
  goals: Goal[];
  weights: WeightRecord[];
  teams: Team[];
  currentTeamId: string | null;
  chat: ChatMessage[];
  usedFoods: Record<string, number>; // 我常吃：名字 → 次数
  pendingRecord: unknown; // 记录流程中间态（小体积）

  setHydrated: () => void;
  finishOnboarding: (p: { nickname: string; avatar: number; persona: PersonaId; goal?: Omit<Goal, "id" | "checkins" | "createdAt"> }) => void;
  set: (p: Partial<State>) => void;
  setSettings: (p: Partial<Settings>) => void;
  upsertGoal: (g: Goal) => void;
  removeGoal: (id: string) => void;
  toggleGoalCheckin: (id: string, date?: string) => void;
  addWeight: (w: Omit<WeightRecord, "id">) => void;
  removeWeight: (id: string) => void;
  updateTeam: (id: string, fn: (t: Team) => Team) => void;
  addTeam: (t: Team) => void;
  pushChat: (m: Omit<ChatMessage, "id" | "time">) => string;
  updateChat: (id: string, p: Partial<ChatMessage>) => void;
  bumpFoods: (names: string[]) => void;
  resetAll: () => void;
};

const initial = () => ({
  onboarded: false,
  nickname: "",
  avatar: 0,
  persona: "nuomi" as PersonaId,
  weather: null,
  settings: { watermark: true, weightEnabled: true, notifyMeal: true, notifyTeam: true, confetti: true, shareProfile: true },
  goals: seedGoals(),
  weights: seedWeights(),
  teams: [seedTeam()],
  currentTeamId: "team-seed",
  chat: [] as ChatMessage[],
  usedFoods: { 牛肉面: 3, 番茄炒蛋: 2, 珍珠奶茶: 2, 米饭: 4, 饺子: 1 } as Record<string, number>,
  pendingRecord: null,
});

export const useApp = create<State>()(
  persist(
    (set) => ({
      hydrated: false,
      ...initial(),
      setHydrated: () => set({ hydrated: true }),
      finishOnboarding: ({ nickname, avatar, persona, goal }) =>
        set((s) => ({
          onboarded: true,
          nickname,
          avatar,
          persona,
          goals: goal && !s.goals.some((g) => g.name === goal.name) ? [...s.goals, { ...goal, id: nanoid(), checkins: [], createdAt: Date.now() }] : s.goals,
          teams: s.teams.map((t) => ({
            ...t,
            members: t.members.map((m) => (m.isMe ? { ...m, name: nickname, avatar } : m)),
          })),
        })),
      set: (p) => set(p),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      upsertGoal: (g) =>
        set((s) => ({ goals: s.goals.some((x) => x.id === g.id) ? s.goals.map((x) => (x.id === g.id ? g : x)) : [...s.goals, g] })),
      removeGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
      toggleGoalCheckin: (id, date = today()) =>
        set((s) => ({
          goals: s.goals.map((g) =>
            g.id !== id ? g : { ...g, checkins: g.checkins.includes(date) ? g.checkins.filter((d) => d !== date) : [...g.checkins, date] },
          ),
        })),
      addWeight: (w) => set((s) => ({ weights: [...s.weights, { ...w, id: nanoid() }].sort((a, b) => a.date.localeCompare(b.date)) })),
      removeWeight: (id) => set((s) => ({ weights: s.weights.filter((w) => w.id !== id) })),
      updateTeam: (id, fn) => set((s) => ({ teams: s.teams.map((t) => (t.id === id ? fn(t) : t)) })),
      addTeam: (t) => set((s) => ({ teams: [...s.teams.filter((x) => x.id !== t.id), t], currentTeamId: t.id })),
      pushChat: (m) => {
        const id = nanoid();
        set((s) => ({ chat: [...s.chat, { ...m, id, time: Date.now() }].slice(-200) }));
        return id;
      },
      updateChat: (id, p) => set((s) => ({ chat: s.chat.map((m) => (m.id === id ? { ...m, ...p } : m)) })),
      bumpFoods: (names) =>
        set((s) => {
          const u = { ...s.usedFoods };
          names.forEach((n) => (u[n] = (u[n] ?? 0) + 1));
          return { usedFoods: u };
        }),
      resetAll: () => set({ ...initial() }),
    }),
    {
      name: "kaka-app",
      version: 1,
      partialize: (s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { hydrated, ...rest } = s;
        return rest;
      },
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);

export const currentTeam = (s: State) => s.teams.find((t) => t.id === s.currentTeamId) ?? null;
