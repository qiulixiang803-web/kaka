"use client";
import { nanoid } from "nanoid";
import { db } from "@/db";
import type { Entry, JournalElement, JournalPage, PeriodType } from "./types";
import { dayjs, periodTypeOf } from "./date";

export const PAGE_W = 1080;
export const PAGE_H = 1920;
export const STICKER_BASE = 340; // 贴纸在 scale=1 时的逻辑宽度

export const FONTS = [
  { id: "hand", name: "手写", css: "'LXGW WenKai', 'Kaiti SC', STKaiti, serif" },
  { id: "sans", name: "黑体", css: "-apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif" },
  { id: "serif", name: "宋体", css: "'Songti SC', 'Noto Serif SC', SimSun, serif" },
];
export const fontCss = (id?: string) => FONTS.find((f) => f.id === id)?.css ?? FONTS[0].css;

const jitter = () => Math.round((Math.random() * 12 - 6) * 10) / 10;

export function titleElements(periodKey: string, z = 1): JournalElement[] {
  const t = periodTypeOf(periodKey);
  let title = periodKey;
  if (t === "day") title = dayjs(periodKey).format("M月D日 dddd");
  return [
    { id: nanoid(), type: "text", x: 90, y: 110, scale: 1, rotation: -2, zIndex: z, text: title, fontFamily: "hand", fontSize: 76, color: "#2F2A26", align: "left" },
    { id: nanoid(), type: "tape", x: 760, y: 100, scale: 0.7, rotation: 8, zIndex: z + 1, tapeStyle: "tomato-stripe" },
  ];
}

/** 网格空位：3 列，从标题下方开始 */
export function gridSlot(i: number): { x: number; y: number } {
  const col = i % 3;
  const row = Math.floor(i / 3) % 4; // 超过 12 张从头错位叠放
  const lap = Math.floor(i / 12) * 60;
  // 返回贴纸中心点
  return { x: 220 + col * 320 + (row % 2 ? 30 : -10) + lap, y: 470 + row * 430 + lap };
}

function occupiedCount(page: JournalPage) {
  return page.elements.filter((e) => e.type === "sticker").length;
}

export function stickerWithLabel(page: JournalPage, stickerId: string, entryItemId: string | undefined, name: string, slot?: { x: number; y: number }): JournalElement[] {
  const maxZ = page.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
  const pos = slot ?? gridSlot(occupiedCount(page));
  const s: JournalElement = { id: nanoid(), type: "sticker", x: pos.x, y: pos.y, scale: 0.85, rotation: jitter(), zIndex: maxZ + 1, stickerId, linkedEntryItemId: entryItemId };
  const l: JournalElement = { id: nanoid(), type: "label", x: pos.x - 90, y: pos.y + 150, scale: 1, rotation: jitter() / 2, zIndex: maxZ + 2, text: name, fontFamily: "hand", fontSize: 44, color: "#2F2A26", align: "left", linkedEntryItemId: entryItemId };
  return [s, l];
}

export function blankPage(periodKey: string): JournalPage {
  return {
    id: nanoid(),
    periodType: periodTypeOf(periodKey) as PeriodType,
    periodKey,
    background: { type: "paper", value: "cream" },
    frame: "none",
    elements: titleElements(periodKey),
    updatedAt: Date.now(),
  };
}

/** 从当天记录自动排版生成日页（不写库） */
export async function autoDayPage(date: string): Promise<JournalPage> {
  const page = blankPage(date);
  const entries = await db().entries.where("date").equals(date).sortBy("createdAt");
  for (const e of entries)
    for (const it of e.items)
      if (it.stickerId) page.elements.push(...stickerWithLabel(page, it.stickerId, it.id, it.name));
  return page;
}

export async function getPage(periodKey: string): Promise<JournalPage | undefined> {
  return db().journalPages.where("periodKey").equals(periodKey).first();
}

export async function getOrAutoPage(periodKey: string): Promise<{ page: JournalPage; saved: boolean }> {
  const p = await getPage(periodKey);
  if (p) return { page: p, saved: true };
  if (periodTypeOf(periodKey) === "day") return { page: await autoDayPage(periodKey), saved: false };
  return { page: blankPage(periodKey), saved: false };
}

export async function savePage(page: JournalPage) {
  await db().journalPages.put({ ...page, updatedAt: Date.now() });
}

/** 新记录完成后，把贴纸摆进当天日页空位 */
export async function placeEntryOnDayPage(entry: Entry) {
  const existing = await getPage(entry.date);
  if (!existing) return; // 未编辑过的日页会自动从记录生成
  const page = { ...existing, elements: [...existing.elements] };
  const onPage = new Set(page.elements.map((e) => e.linkedEntryItemId).filter(Boolean));
  for (const it of entry.items) {
    if (!it.stickerId || onPage.has(it.id)) continue;
    page.elements.push(...stickerWithLabel(page, it.stickerId, it.id, it.name));
  }
  await savePage(page);
}

/** 改名同步：记录 + 贴纸 + 所有手帐页里关联的名字标签 */
export async function renameItemEverywhere(entryItemId: string, name: string) {
  const d = db();
  await d.transaction("rw", d.entries, d.stickers, d.journalPages, async () => {
    const entries = await d.entries.toArray();
    for (const e of entries) {
      const it = e.items.find((i) => i.id === entryItemId);
      if (it) {
        it.name = name;
        await d.entries.put(e);
      }
    }
    await d.stickers.where("entryItemId").equals(entryItemId).modify({ name });
    const pages = await d.journalPages.toArray();
    for (const p of pages) {
      let changed = false;
      for (const el of p.elements)
        if (el.type === "label" && el.linkedEntryItemId === entryItemId && el.text !== name) {
          el.text = name;
          changed = true;
        }
      if (changed) await d.journalPages.put(p);
    }
  });
}

/** 删除记录；可选同时移除手帐上的贴纸 */
export async function deleteEntry(entryId: string, removeStickers: boolean) {
  const d = db();
  const e = await d.entries.get(entryId);
  if (!e) return;
  const itemIds = new Set(e.items.map((i) => i.id));
  await d.transaction("rw", d.entries, d.stickers, d.journalPages, async () => {
    await d.entries.delete(entryId);
    if (removeStickers) {
      for (const it of e.items) if (it.stickerId) await d.stickers.delete(it.stickerId);
      const pages = await d.journalPages.toArray();
      for (const p of pages) {
        const els = p.elements.filter((el) => !(el.linkedEntryItemId && itemIds.has(el.linkedEntryItemId as string)));
        if (els.length !== p.elements.length) await d.journalPages.put({ ...p, elements: els });
      }
    }
  });
}
