"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { Check, Combine, Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Chip, COMPANIES, MOODS, PageHeader, PLACES, PrimaryButton, useBlobUrl } from "@/components/common";
import { useRecord, type DraftItem } from "@/store/record";
import { useApp } from "@/store/app";
import { recognizeFood, CONFIDENCE_LABEL } from "@/lib/recognize";
import { db } from "@/db";
import { emojiFor, findFood } from "@/data/foods";
import { MEAL_LABEL } from "@/lib/date";
import { commitDraft } from "@/lib/records";
import type { Meal } from "@/lib/types";
import { NameSheet } from "@/components/name-sheet";

export default function Confirm() {
  const router = useRouter();
  const { draft, patch } = useRecord();
  const usedFoods = useApp((s) => s.usedFoods);
  const bumpFoods = useApp((s) => s.bumpFoods);
  const photo = useBlobUrl("images", draft?.photoId);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<DraftItem | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!draft) {
      router.replace("/record/new");
      return;
    }
    if (draft.recognized || !draft.photoId) return;
    let alive = true;
    setLoading(true);
    (async () => {
      const rec = await db().images.get(draft.photoId!);
      const items = rec ? await recognizeFood(rec.blob) : [];
      if (!alive) return;
      patch({
        recognized: true,
        items: items.map((i) => ({ id: nanoid(), name: i.name, category: i.category, emoji: emojiFor(i.name, i.category), confidence: i.confidence, bbox: i.bbox })),
      });
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.photoId, draft?.recognized]);

  const frequent = useMemo(() => Object.entries(usedFoods).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n]) => n), [usedFoods]);

  if (!draft) return null;
  const items = draft.items;

  const setItems = (next: DraftItem[]) => patch({ items: next });
  const addItem = (name: string) => {
    const n = name.trim();
    if (!n) return;
    const f = findFood(n);
    setItems([...items, { id: nanoid(), name: n, category: f?.category ?? "other", emoji: emojiFor(n, f?.category) }]);
  };
  const merge = () => {
    const pick = items.filter((i) => selected.includes(i.id));
    if (pick.length < 2) return;
    const merged: DraftItem = { ...pick[0], id: nanoid(), name: pick.map((p) => p.name).join("+").slice(0, 16), bbox: undefined };
    setItems([...items.filter((i) => !selected.includes(i.id)), merged]);
    setSelected([]);
  };

  async function next() {
    bumpFoods(items.map((i) => i.name));
    if (draft!.photoId && items.length > 0) {
      router.push("/record/cutout");
      return;
    }
    setSaving(true);
    try {
      const e = await commitDraft(draft!);
      router.replace(`/record/done?entry=${e.id}`);
    } catch {
      toast("没存上，再点一次试试");
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title={draft.photoId ? "看看识别得对不对" : "写下这一餐"} />
      <div className="flex-1 space-y-5 px-4 pb-32">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="h-44 w-full rounded-3xl object-cover" />
        )}

        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">吃了这些</h2>
            {selected.length >= 2 && (
              <button onClick={merge} className="flex items-center gap-1 text-sm text-tomato">
                <Combine className="size-4" /> 合并成一个
              </button>
            )}
          </div>
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-2xl bg-line/60" />
              ))}
              <p className="pt-1 text-center text-xs text-ink2">咔卡正在认真看…</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {items.length === 0 && <li className="rounded-2xl bg-cream p-3 text-sm text-ink2">没认出来也没关系，手动加一下，或者直接记下来。</li>}
              {items.map((it) => (
                <li key={it.id} className={`flex items-center gap-3 rounded-2xl border p-2.5 ${selected.includes(it.id) ? "border-tomato bg-tomato/5" : "border-line"}`}>
                  <button
                    aria-label="选择"
                    onClick={() => setSelected((s) => (s.includes(it.id) ? s.filter((x) => x !== it.id) : [...s, it.id]))}
                    className={`grid size-5 place-items-center rounded-full border ${selected.includes(it.id) ? "border-tomato bg-tomato text-white" : "border-line"}`}
                  >
                    {selected.includes(it.id) && <Check className="size-3" />}
                  </button>
                  <span className="text-2xl">{it.emoji}</span>
                  <button className="flex-1 text-left" onClick={() => setEditing(it)}>
                    <div className="font-medium">{it.name}</div>
                    {it.confidence && <div className="text-xs text-ink2">{CONFIDENCE_LABEL[it.confidence]}</div>}
                  </button>
                  <button aria-label="改名" onClick={() => setEditing(it)} className="p-1.5 text-ink2">
                    <Pencil className="size-4" />
                  </button>
                  <button aria-label="删除" onClick={() => setItems(items.filter((x) => x.id !== it.id))} className="p-1.5 text-ink2">
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => setAdding(true)} className="mt-3 flex w-full items-center justify-center gap-1 rounded-2xl border border-dashed border-line py-2.5 text-sm text-ink2">
            <Plus className="size-4" /> 手动添加
          </button>
          {frequent.length > 0 && (
            <div className="mt-3">
              <div className="mb-2 text-xs text-ink2">我常吃</div>
              <div className="flex flex-wrap gap-2">
                {frequent.map((n) => (
                  <Chip key={n} onClick={() => addItem(n)}>
                    {emojiFor(n)} {n}
                  </Chip>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="card space-y-4 p-4">
          <h2 className="font-semibold">补充一下（都可以不填）</h2>
          <Row label="餐次">
            {(Object.keys(MEAL_LABEL) as Meal[]).map((m) => (
              <Chip key={m} active={draft.meal === m} onClick={() => patch({ meal: m })}>
                {MEAL_LABEL[m]}
              </Chip>
            ))}
          </Row>
          <Row label="时间">
            <input type="time" value={draft.time} onChange={(e) => patch({ time: e.target.value })} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm" />
          </Row>
          <Row label="心情">
            {MOODS.map((m) => (
              <button key={m.id} aria-label={m.label} onClick={() => patch({ mood: draft.mood === m.id ? undefined : m.id })} className={`grid size-10 place-items-center rounded-full text-xl ${draft.mood === m.id ? "bg-butter/60 ring-2 ring-butter" : "bg-cream"}`}>
                {m.emoji}
              </button>
            ))}
          </Row>
          <Row label="和谁">
            {COMPANIES.map((c) => (
              <Chip key={c.id} active={draft.company === c.id} onClick={() => patch({ company: draft.company === c.id ? undefined : c.id })}>
                {c.label}
              </Chip>
            ))}
          </Row>
          <Row label="在哪">
            {PLACES.map((c) => (
              <Chip key={c.id} active={draft.place === c.id} onClick={() => patch({ place: draft.place === c.id ? undefined : c.id })}>
                {c.label}
              </Chip>
            ))}
          </Row>
          <Row label="自己做的">
            <Chip active={draft.homemade === true} onClick={() => patch({ homemade: draft.homemade ? undefined : true })}>
              🍳 是自己做的
            </Chip>
          </Row>
          <textarea value={draft.note ?? ""} onChange={(e) => patch({ note: e.target.value.slice(0, 80) })} placeholder="碎碎念一句…" className="h-20 w-full resize-none rounded-2xl border border-line bg-cream p-3 text-sm outline-none" />
        </section>
      </div>

      <div className="safe-bottom sticky bottom-0 border-t border-line bg-white/95 p-4 backdrop-blur">
        <PrimaryButton className="w-full" disabled={loading || saving} onClick={next}>
          {saving ? "正在贴…" : draft.photoId && items.length ? "下一步：做成贴纸" : "记下来"}
        </PrimaryButton>
      </div>

      <NameSheet
        open={!!editing || adding}
        title={adding ? "加一个食物" : "改个名字"}
        initial={editing?.name ?? ""}
        onClose={() => {
          setEditing(null);
          setAdding(false);
        }}
        onSubmit={(name) => {
          if (adding) addItem(name);
          else if (editing) {
            const f = findFood(name);
            setItems(items.map((x) => (x.id === editing.id ? { ...x, name, emoji: f?.emoji ?? x.emoji, category: f?.category ?? x.category } : x)));
          }
          setEditing(null);
          setAdding(false);
        }}
      />
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-14 shrink-0 pt-1.5 text-sm text-ink2">{label}</div>
      <div className="flex flex-1 flex-wrap gap-2">{children}</div>
    </div>
  );
}

