import { nanoid } from "nanoid";
import { db } from "./index";
import { dayjs } from "@/lib/date";
import type { Entry, Sticker, FoodCategory, Goal, Team, TeamMember, WeightRecord } from "@/lib/types";

const SEED_STICKERS: { file: string; name: string; category: FoodCategory; emoji: string }[] = [
  { file: "soy-milk", name: "豆浆", category: "drink", emoji: "🥛" },
  { file: "dumpling", name: "饺子", category: "staple", emoji: "🥟" },
  { file: "beef-noodle", name: "牛肉面", category: "staple", emoji: "🍜" },
  { file: "milk-tea", name: "珍珠奶茶", category: "drink", emoji: "🧋" },
  { file: "tomato-egg", name: "番茄炒蛋", category: "veggie", emoji: "🍅" },
  { file: "rice", name: "米饭", category: "staple", emoji: "🍚" },
  { file: "latte", name: "拿铁", category: "drink", emoji: "☕" },
  { file: "burger", name: "汉堡", category: "staple", emoji: "🍔" },
  { file: "salad", name: "沙拉", category: "veggie", emoji: "🥗" },
  { file: "apple", name: "苹果", category: "fruit", emoji: "🍎" },
  { file: "cake", name: "蛋糕", category: "dessert", emoji: "🍰" },
  { file: "watermelon", name: "西瓜", category: "fruit", emoji: "🍉" },
];

// 3 天 × 2 条，每条 2 个物品，共 12 张贴纸
const SEED_ENTRIES: { dayOffset: number; time: string; meal: Entry["meal"]; idx: number[]; mood: Entry["mood"]; company: Entry["company"]; place: Entry["place"]; homemade: boolean; note: string }[] = [
  { dayOffset: -2, time: "08:10", meal: "breakfast", idx: [0, 1], mood: "good", company: "family", place: "home", homemade: true, note: "妈妈包的饺子" },
  { dayOffset: -2, time: "12:30", meal: "lunch", idx: [2, 3], mood: "great", company: "colleagues", place: "restaurant", homemade: false, note: "楼下那家面馆" },
  { dayOffset: -1, time: "19:05", meal: "dinner", idx: [4, 5], mood: "ok", company: "alone", place: "home", homemade: true, note: "第一次自己炒" },
  { dayOffset: -1, time: "15:20", meal: "snack", idx: [6, 7], mood: "meh", company: "friends", place: "onroad", homemade: false, note: "赶路随便吃了点" },
  { dayOffset: 0, time: "12:15", meal: "lunch", idx: [8, 9], mood: "good", company: "colleagues", place: "office", homemade: false, note: "" },
  { dayOffset: 0, time: "16:00", meal: "snack", idx: [10, 11], mood: "great", company: "friends", place: "office", homemade: false, note: "同事生日" },
];

export async function seedDatabase(): Promise<boolean> {
  const d = db();
  const flag = await d.meta.get("seeded");
  if (flag) return false;
  const stickerBlobs = await Promise.all(
    SEED_STICKERS.map(async (s) => {
      const res = await fetch(`/seed/${s.file}.svg`);
      return new Blob([await res.text()], { type: "image/svg+xml" });
    }),
  );
  const entries: Entry[] = [];
  const stickers: Sticker[] = [];
  for (const se of SEED_ENTRIES) {
    const date = dayjs().add(se.dayOffset, "day").format("YYYY-MM-DD");
    const items = se.idx.map((i) => {
      const s = SEED_STICKERS[i];
      const itemId = nanoid();
      const stickerId = nanoid();
      stickers.push({ id: stickerId, blob: stickerBlobs[i], name: s.name, entryItemId: itemId, date, method: "seed" as const, createdAt: Date.now() });
      return { id: itemId, name: s.name, category: s.category, emoji: s.emoji, stickerId };
    });
    entries.push({
      id: nanoid(),
      date,
      time: se.time,
      meal: se.meal,
      items,
      mood: se.mood,
      company: se.company,
      place: se.place,
      homemade: se.homemade,
      note: se.note,
      createdAt: dayjs(`${date} ${se.time}`).valueOf(),
    });
  }
  await d.transaction("rw", d.entries, d.stickers, d.meta, async () => {
    await d.stickers.bulkPut(stickers);
    await d.entries.bulkPut(entries);
    await d.meta.put({ key: "seeded", value: Date.now() });
  });
  return true;
}

// ---------- zustand 侧的种子 ----------
const pastDays = (n: number, skip: number[] = []) =>
  Array.from({ length: n }, (_, i) => i).filter((i) => !skip.includes(i)).map((i) => dayjs().subtract(i, "day").format("YYYY-MM-DD"));

export function seedTeam(myName = "我", myAvatar = 0): Team {
  const mk = (id: string, name: string, avatar: number, skip: number[], newFoods: number, stickers: number, task: boolean, cheers: number): TeamMember => ({
    id,
    name,
    avatar,
    checkins: pastDays(10, skip),
    cheersSent: Array.from({ length: cheers }, (_, i) => ({ date: dayjs().subtract(i % 5, "day").format("YYYY-MM-DD"), to: "me" })),
    newFoods,
    stickersThisWeek: stickers,
    weeklyTaskDone: task,
  });
  const members: TeamMember[] = [
    { ...mk("me", myName, myAvatar, [0, 4], 1, 6, false, 0), isMe: true, cheersSent: [] },
    mk("m1", "阿岚", 1, [0, 3, 6], 2, 5, false, 4),
    mk("m2", "小满", 2, [], 3, 11, true, 8),
    mk("m3", "豆豆", 3, [1, 2], 0, 4, false, 2),
    mk("m4", "Kiki", 4, [0, 5], 1, 7, true, 6),
    mk("m5", "老周", 5, [2, 3, 4, 6], 0, 2, false, 1),
  ];
  return {
    id: "team-seed",
    name: "晚饭搭子",
    badge: "🍚",
    theme: "tomato",
    size: 6,
    code: "FAN123",
    members,
    feed: [
      { id: nanoid(), memberId: "m2", text: "贴了一张「番茄牛腩汤」", time: Date.now() - 1000 * 60 * 40 },
      { id: nanoid(), memberId: "m4", text: "给小满送了一朵小花 🌼", time: Date.now() - 1000 * 60 * 90 },
      { id: nanoid(), memberId: "m1", text: "完成了「每天吃早餐」", time: Date.now() - 1000 * 60 * 60 * 5 },
    ],
    nudges: [],
    hideMyRank: false,
  };
}

export function seedMockTeam(myName: string, myAvatar: number): Team {
  const base = seedTeam(myName, myAvatar);
  return {
    ...base,
    id: "team-kaka88",
    name: "早八干饭团",
    badge: "🥟",
    theme: "matcha",
    code: "KAKA88",
    size: 5,
    members: [
      { ...base.members[0], checkins: [], cheersSent: [], newFoods: 0, stickersThisWeek: 0 },
      { ...base.members[2], id: "k1", name: "橙子", avatar: 6 },
      { ...base.members[4], id: "k2", name: "阿布", avatar: 7 },
      { ...base.members[1], id: "k3", name: "芝麻", avatar: 3 },
    ],
    feed: [{ id: nanoid(), memberId: "k1", text: "欢迎新朋友加入！", time: Date.now() - 60000 }],
  };
}

export function seedGoals(): Goal[] {
  return [
    {
      id: nanoid(),
      name: "每天记录",
      icon: "📒",
      frequency: { kind: "daily" },
      startDate: dayjs().subtract(9, "day").format("YYYY-MM-DD"),
      visibility: "team",
      checkins: pastDays(9, [0]),
      createdAt: Date.now(),
    },
    {
      id: nanoid(),
      name: "每天吃早餐",
      icon: "🍳",
      frequency: { kind: "daily" },
      startDate: dayjs().subtract(6, "day").format("YYYY-MM-DD"),
      visibility: "private",
      checkins: pastDays(6, [0, 3]),
      createdAt: Date.now(),
    },
  ];
}

export function seedWeights(): WeightRecord[] {
  const vals = [52.4, 52.1, 52.6, 52.3, 52.0, 52.2, 51.9, 52.1];
  const statuses: WeightRecord["status"][] = ["normal", "normal", "puffy", "normal", "badsleep", "normal", "normal", "period"];
  return vals.map((v, i) => ({
    id: nanoid(),
    date: dayjs().subtract((7 - i) * 2, "day").format("YYYY-MM-DD"),
    value: v,
    status: statuses[i],
  }));
}
