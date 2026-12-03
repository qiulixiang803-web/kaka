"use client";
import { useEffect, useState } from "react";
import { Chip, PrimaryButton } from "@/components/common";
import { FOODS } from "@/data/foods";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export function NameSheet({ open, title, initial, onClose, onSubmit, suggestions = true }: { open: boolean; title: string; initial: string; onClose: () => void; onSubmit: (v: string) => void; suggestions?: boolean }) {
  const [v, setV] = useState(initial);
  useEffect(() => setV(initial), [initial, open]);
  const sug = v ? FOODS.filter((f) => f.name.includes(v) && f.name !== v).slice(0, 6) : [];
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="mx-auto max-w-[390px] rounded-t-3xl pb-[calc(16px+env(safe-area-inset-bottom))]">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <form
          className="space-y-3 px-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (v.trim()) onSubmit(v.trim().slice(0, 16));
          }}
        >
          <input autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder="比如：番茄炒蛋" maxLength={16} className="h-12 w-full rounded-2xl border border-line bg-cream px-4 text-base outline-none focus:border-tomato" />
          {suggestions && sug.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {sug.map((f) => (
                <Chip key={f.name} onClick={() => onSubmit(f.name)}>
                  {f.emoji} {f.name}
                </Chip>
              ))}
            </div>
          )}
          <PrimaryButton type="submit" className="w-full" disabled={!v.trim()}>
            好了
          </PrimaryButton>
        </form>
      </SheetContent>
    </Sheet>
  );
}
