import Dexie, { type Table } from "dexie";
import type { Entry, ImageRecord, JournalPage, Sticker } from "@/lib/types";

export class KakaDB extends Dexie {
  images!: Table<ImageRecord, string>;
  stickers!: Table<Sticker, string>;
  entries!: Table<Entry, string>;
  journalPages!: Table<JournalPage, string>;
  meta!: Table<{ key: string; value: unknown }, string>;

  constructor() {
    super("kaka");
    this.version(1).stores({
      images: "id, createdAt",
      stickers: "id, date, entryItemId, createdAt",
      entries: "id, date, createdAt",
      journalPages: "id, &periodKey, periodType, updatedAt",
      meta: "key",
    });
  }
}

let _db: KakaDB | null = null;
export function db(): KakaDB {
  if (typeof window === "undefined") throw new Error("db() 只能在浏览器中调用");
  if (!_db) _db = new KakaDB();
  return _db;
}

export async function getBlobUrl(table: "images" | "stickers", id: string): Promise<string | null> {
  const rec = await db()[table].get(id);
  return rec ? URL.createObjectURL(rec.blob) : null;
}

/** 修改食物名：同步 entry.items 与贴纸名 */
export async function renameEntryItem(entryItemId: string, name: string) {
  const d = db();
  await d.transaction("rw", d.entries, d.stickers, async () => {
    const entries = await d.entries.toArray();
    for (const e of entries) {
      const it = e.items.find((i) => i.id === entryItemId);
      if (it) {
        it.name = name;
        await d.entries.put(e);
      }
    }
    await d.stickers.where("entryItemId").equals(entryItemId).modify({ name });
  });
}
