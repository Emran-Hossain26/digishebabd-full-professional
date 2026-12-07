// Showcase admin — everything written on the homepage, in both languages.

import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AdminPageHeader } from "@/components/admin/bits";
import { BiField, BiList, BiPairList, emptyBi } from "@/components/admin/bi-field";
import { useAuth } from "@/context/auth";
import { db, useSettings } from "@/data/store";
import { DEFAULT_SHOWCASE } from "@/data/software-seed";
import type { ShowcaseSettings } from "@/data/types";

const SECTION_LABELS: [keyof ShowcaseSettings["sections"], string][] = [
  ["industries", "Industries strip"],
  ["software", "Software showcase"],
  ["process", "How we work"],
  ["why", "Why Digital Sheba"],
  ["shop", "Digital products block"],
  ["cta", "Closing call to action"],
];

export function ShowcaseAdmin() {
  const settings = useSettings();
  const { user } = useAuth();
  const [draft, setDraft] = useState<ShowcaseSettings>(() => structuredClone(settings.showcase));
  const set = (p: Partial<ShowcaseSettings>) => setDraft((d) => ({ ...d, ...p }));
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings.showcase);

  const save = async () => {
    await db.putSettings({ ...db.getSettings(), showcase: draft });
    await db.logActivity(user?.email ?? "system", "Updated homepage showcase");
    toast.success("Homepage saved");
  };

  return (
    <div>
      <AdminPageHeader
        title="Showcase (homepage)"
        subtitle="Hero, numbers, process and calls to action, in English and Bangla. Phone, email and social links are in Site Settings."
        actions={
          <>
            <Button variant="outline" onClick={() => setDraft(structuredClone(DEFAULT_SHOWCASE))}><RotateCcw className="h-4 w-4" /> Reset to defaults</Button>
            <Button onClick={save} disabled={!dirty}><Save className="h-4 w-4" /> Save changes</Button>
          </>
        }
      />

      <div className="space-y-5">
        <Card className="pt-6">
          <CardContent className="space-y-4">
            <h2 className="font-extrabold">Hero</h2>
            <BiField label="Small label above the title" value={draft.heroEyebrow} onChange={(v) => set({ heroEyebrow: v })} />
            <BiField label="Title" value={draft.heroTitle} rows={2} onChange={(v) => set({ heroTitle: v })} />
            <BiField label="Subtitle" value={draft.heroSubtitle} rows={3} onChange={(v) => set({ heroSubtitle: v })} />
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardContent className="space-y-4">
            <h2 className="font-extrabold">Numbers under the hero</h2>
            <p className="text-xs text-muted-foreground">Only publish numbers that are true and that you can show evidence for.</p>
            {draft.stats.map((s, i) => (
              <div key={i} className="grid items-end gap-3 rounded-xl border border-border p-4 sm:grid-cols-[120px_1fr_auto]">
                <div className="space-y-1.5">
                  <Label htmlFor={`st-${i}`}>Value</Label>
                  <Input id={`st-${i}`} value={s.value} onChange={(e) => set({ stats: draft.stats.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)) })} />
                </div>
                <BiField label={`Label ${i + 1}`} value={s.label} onChange={(v) => set({ stats: draft.stats.map((x, k) => (k === i ? { ...x, label: v } : x)) })} />
                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label="Remove number" onClick={() => set({ stats: draft.stats.filter((_, k) => k !== i) })}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => set({ stats: [...draft.stats, { value: "", label: emptyBi() }] })}><Plus className="h-3.5 w-3.5" /> Add number</Button>
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardContent className="space-y-4">
            <h2 className="font-extrabold">Industries strip</h2>
            <BiList label="Industries" items={draft.industries} onChange={(v) => set({ industries: v })} addLabel="Add industry" />
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardContent className="space-y-4">
            <h2 className="font-extrabold">Software block</h2>
            <p className="text-xs text-muted-foreground">The cards themselves are managed in <Link to="/admin/software" className="font-semibold text-primary underline">Software</Link>.</p>
            <BiField label="Title" value={draft.softwareTitle} onChange={(v) => set({ softwareTitle: v })} />
            <BiField label="Subtitle" value={draft.softwareSubtitle} rows={2} onChange={(v) => set({ softwareSubtitle: v })} />
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardContent>
            <BiPairList label="How we work (steps)" items={draft.process} keys={["title", "text"]} labels={["Step title", "Step text"]} onChange={(v) => set({ process: v })} addLabel="Add step" />
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardContent>
            <BiPairList label="Why Digital Sheba (points)" items={draft.why} keys={["title", "text"]} labels={["Point title", "Point text"]} onChange={(v) => set({ why: v })} addLabel="Add point" />
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardContent className="space-y-4">
            <h2 className="font-extrabold">Digital products block</h2>
            <BiField label="Title" value={draft.shopTitle} onChange={(v) => set({ shopTitle: v })} />
            <BiField label="Subtitle" value={draft.shopSubtitle} rows={2} onChange={(v) => set({ shopSubtitle: v })} />
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardContent className="space-y-4">
            <h2 className="font-extrabold">Closing call to action</h2>
            <BiField label="Title" value={draft.ctaTitle} onChange={(v) => set({ ctaTitle: v })} />
            <BiField label="Text" value={draft.ctaText} rows={2} onChange={(v) => set({ ctaText: v })} />
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardContent>
            <h2 className="mb-3 font-extrabold">Sections on or off</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {SECTION_LABELS.map(([key, label]) => (
                <label key={key} className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm font-semibold">
                  {label}
                  <Switch checked={draft.sections[key]} onCheckedChange={(v) => set({ sections: { ...draft.sections, [key]: v } })} />
                </label>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
