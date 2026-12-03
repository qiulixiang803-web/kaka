"use client";
import { nanoid } from "nanoid";
import { db } from "@/db";
import type { Entry } from "./types";
import type { Draft } from "@/store/record";
import { emojiSticker } from "./sticker";
import { placeEntryOnDayPage } from "./journal";

/** 把草稿落库：缺贴纸的物品用 emoji 生成，写 entry，并放进当天手帐 */
export async function commitDraft(draft: Draft): Promise<Entry> {
  const d = db();
  const items = [];
  for (const it of draft.items) {
    let stickerId = it.stickerId;
    if (!stickerId) {
      stickerId = nanoid();
      const blob = await emojiSticker(it.emoji);
      await d.stickers.put({ id: stickerId, blob, name: it.name, entryItemId: it.id, date: draft.date, method: "text", createdAt: Date.now() });
    } else {
      await d.stickers.update(stickerId, { name: it.name, entryItemId: it.id, date: draft.date });
    }
    items.push({ id: it.id, name: it.name, category: it.category, emoji: it.emoji, stickerId });
  }
  const entry: Entry = {
    id: draft.entryId ?? nanoid(),
    date: draft.date,
    time: draft.time,
    meal: draft.meal,
    photoId: draft.photoId,
    items,
    mood: draft.mood,
    company: draft.company,
    place: draft.place,
    homemade: draft.homemade,
    note: draft.note?.trim() || undefined,
    createdAt: Date.now(),
  };
  await d.entries.put(entry);
  await placeEntryOnDayPage(entry);
  return entry;
}
