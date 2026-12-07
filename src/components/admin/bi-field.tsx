// Bilingual editing blocks for the admin: one field, a list of fields, and a list of pairs.

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Bi } from "@/data/types";

export const emptyBi = (): Bi => ({ en: "", bn: "" });

/** One bilingual value: English and Bangla side by side. */
export function BiField({
  label,
  value,
  onChange,
  rows,
  hint,
}: {
  label: string;
  value: Bi;
  onChange: (v: Bi) => void;
  rows?: number;
  hint?: string;
}) {
  const Field = rows ? Textarea : Input;
  const idBase = `bi-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold leading-none">{label}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${idBase}-en`} className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">English</Label>
          <Field id={`${idBase}-en`} rows={rows} value={value.en} onChange={(e) => onChange({ ...value, en: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor={`${idBase}-bn`} className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">বাংলা</Label>
          <Field id={`${idBase}-bn`} rows={rows} value={value.bn} onChange={(e) => onChange({ ...value, bn: e.target.value })} className="mt-1" lang="bn" />
        </div>
      </div>
    </div>
  );
}

function RowTools({ index, count, move, remove }: { index: number; count: number; move: (d: -1 | 1) => void; remove: () => void }) {
  return (
    <div className="flex gap-0.5">
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={index === 0} onClick={() => move(-1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></Button>
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={index === count - 1} onClick={() => move(1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></Button>
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={remove} aria-label="Remove"><Trash2 className="h-3.5 w-3.5" /></Button>
    </div>
  );
}

function moveItem<T>(arr: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

/** A list of bilingual single-line values (e.g. audience, plan features). */
export function BiList({ label, items, onChange, addLabel = "Add" }: { label: string; items: Bi[]; onChange: (v: Bi[]) => void; addLabel?: string }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold leading-none">{label}</p>
      {items.map((it, i) => (
        <div key={i} className="grid items-center gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Input aria-label={`${label} ${i + 1} English`} placeholder="English" value={it.en} onChange={(e) => onChange(items.map((x, k) => (k === i ? { ...x, en: e.target.value } : x)))} />
          <Input aria-label={`${label} ${i + 1} Bangla`} placeholder="বাংলা" lang="bn" value={it.bn} onChange={(e) => onChange(items.map((x, k) => (k === i ? { ...x, bn: e.target.value } : x)))} />
          <RowTools index={i} count={items.length} move={(d) => onChange(moveItem(items, i, d))} remove={() => onChange(items.filter((_, k) => k !== i))} />
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, emptyBi()])}><Plus className="h-3.5 w-3.5" /> {addLabel}</Button>
    </div>
  );
}

/** A list of items that each have two bilingual fields (title + text, name + description, question + answer). */
export function BiPairList<K1 extends string, K2 extends string>({
  label,
  items,
  keys,
  labels,
  onChange,
  addLabel = "Add",
}: {
  label: string;
  items: (Record<K1, Bi> & Record<K2, Bi>)[];
  keys: [K1, K2];
  labels: [string, string];
  onChange: (v: (Record<K1, Bi> & Record<K2, Bi>)[]) => void;
  addLabel?: string;
}) {
  const [k1, k2] = keys;
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold leading-none">{label} <span className="font-normal text-muted-foreground">({items.length})</span></p>
      {items.map((it, i) => (
        <div key={i} className="space-y-3 rounded-xl border border-border p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground">#{i + 1}</span>
            <RowTools index={i} count={items.length} move={(d) => onChange(moveItem(items, i, d))} remove={() => onChange(items.filter((_, k) => k !== i))} />
          </div>
          <BiField label={`${labels[0]} ${i + 1}`} value={it[k1]} onChange={(v) => onChange(items.map((x, k) => (k === i ? { ...x, [k1]: v } : x)))} />
          <BiField label={`${labels[1]} ${i + 1}`} value={it[k2]} rows={2} onChange={(v) => onChange(items.map((x, k) => (k === i ? { ...x, [k2]: v } : x)))} />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...items, { [k1]: emptyBi(), [k2]: emptyBi() } as Record<K1, Bi> & Record<K2, Bi>])}
      >
        <Plus className="h-3.5 w-3.5" /> {addLabel}
      </Button>
    </div>
  );
}
