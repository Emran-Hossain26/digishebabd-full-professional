// Services admin: every service page, in both languages. Leave the price empty and the site shows "Contract for price".

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { BiField, BiList, BiPairList, emptyBi } from "@/components/admin/bi-field";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { ICON_KEYS, Icon } from "@/lib/icons";
import { hasServicePrice, serviceUrl, sortServices } from "@/lib/services";
import { SEED_SERVICES } from "@/data/services-seed";
import type { Service } from "@/data/types";

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const blank = (order: number): Service => ({
  id: "",
  slug: "",
  group: emptyBi(),
  name: emptyBi(),
  tagline: emptyBi(),
  summary: emptyBi(),
  includes: [],
  benefits: [],
  audience: [],
  icon: "wrench",
  published: false,
  featured: false,
  order,
  updatedAt: new Date().toISOString(),
});

export function ServicesAdmin() {
  const services = useData("services");
  const { user } = useAuth();
  const [editing, setEditing] = useState<Service | "new" | null>(null);
  const sorted = sortServices(services);
  // First visit after setup: save the built-in services so edits and toggles have rows to change.
  useEffect(() => {
    if (db.isServicesFallback()) void db.persistDefaultServices().then(() => toast.success("Default services saved to the database")).catch(() => toast.error("Could not save default services"));
  }, []);
  const actor = user?.email ?? "system";

  const patch = async (s: Service, p: Partial<Service>, msg: string) => {
    await db.patch("services", s.id, { ...p, updatedAt: new Date().toISOString() });
    await db.logActivity(actor, msg, s.name.en);
  };

  const move = async (s: Service, dir: -1 | 1) => {
    const other = sorted[sorted.findIndex((x) => x.id === s.id) + dir];
    if (!other) return;
    await db.patch("services", s.id, { order: other.order });
    await db.patch("services", other.id, { order: s.order });
  };

  const duplicate = async (s: Service) => {
    let slug = `${s.slug}-copy`;
    while (services.some((x) => x.slug === slug)) slug += "-2";
    const copy: Service = { ...structuredClone(s), id: slug, slug, name: { en: `${s.name.en} (copy)`, bn: `${s.name.bn} (কপি)` }, published: false, featured: false, order: services.length + 1, updatedAt: new Date().toISOString() };
    await db.put("services", copy);
    await db.logActivity(actor, "Duplicated service", s.name.en);
    toast.success("Duplicated as an unpublished draft");
  };

  const loadDefaults = async () => {
    for (const s of SEED_SERVICES) if (!services.some((x) => x.id === s.id)) await db.put("services", s);
    await db.logActivity(actor, "Loaded default services", `${SEED_SERVICES.length} services`);
    toast.success("Default services loaded");
  };

  const remove = async (s: Service) => {
    await db.remove("services", s.id);
    await db.logActivity(actor, "Deleted service", s.name.en);
    toast.success("Service deleted");
  };

  return (
    <div>
      <AdminPageHeader
        title="Services"
        subtitle={`${services.filter((s) => s.published).length} published of ${services.length} · edit pages, prices and order`}
        actions={
          <div className="flex gap-2">
            {services.length < SEED_SERVICES.length && <Button variant="outline" onClick={loadDefaults}>Load default services</Button>}
            <Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> New service</Button>
          </div>
        }
      />

      <div className="space-y-3">
        {sorted.map((s) => (
          <Card key={s.id} className="pt-5">
            <CardContent>
              <div className="flex flex-wrap items-center gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon name={s.icon} className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-bold">
                    {s.name.en}
                    {s.featured && <Star className="h-3.5 w-3.5 fill-primary text-primary" aria-label="Featured" />}
                    {!s.published && <Badge variant="secondary">Draft</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">{s.group.en} · {hasServicePrice(s) ? `from ${s.startingPrice}` : "contract for price"}</p>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  Published
                  <Switch checked={s.published} onCheckedChange={(v) => patch(s, { published: v }, v ? "Published service" : "Unpublished service")} aria-label={`Publish ${s.name.en}`} />
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  Featured
                  <Switch checked={s.featured} onCheckedChange={(v) => patch(s, { featured: v }, "Changed featured flag")} aria-label={`Feature ${s.name.en}`} />
                </label>
                <div className="flex items-center gap-0.5">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => move(s, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => move(s, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
                  {s.published ? (
                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild><a href={serviceUrl(s)} target="_blank" rel="noopener" aria-label="View on site"><Eye className="h-4 w-4" /></a></Button>
                  ) : (
                    <Button variant="ghost" size="icon" className="h-8 w-8" disabled aria-label="Not published"><EyeOff className="h-4 w-4" /></Button>
                  )}
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => duplicate(s)} aria-label="Duplicate"><Copy className="h-4 w-4" /></Button>
                  <Button variant="outline" size="sm" className="ml-1" onClick={() => setEditing(s)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                  <ConfirmButton
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    title={`Delete "${s.name.en}"?`}
                    description="The service page will disappear from the site. This cannot be undone."
                    onConfirm={() => remove(s)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </ConfirmButton>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {sorted.length === 0 && <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">No services yet. Add the first one.</p>}
      </div>

      {editing && <ServiceDialog service={editing === "new" ? null : editing} nextOrder={services.length + 1} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ServiceDialog({ service, nextOrder, onClose }: { service: Service | null; nextOrder: number; onClose: () => void }) {
  const { user } = useAuth();
  const all = useData("services");
  const isNew = service === null;
  const [form, setForm] = useState<Service>(service ? structuredClone(service) : blank(nextOrder));
  const set = (p: Partial<Service>) => setForm((f) => ({ ...f, ...p }));

  const save = async () => {
    const slug = isNew ? slugify(form.slug || form.name.en) : form.slug;
    if (!form.name.en.trim()) return toast.error("English name is required");
    if (!form.name.bn.trim()) return toast.error("Bangla name is required");
    if (!form.group.en.trim()) return toast.error("Group is required");
    if (!slug) return toast.error("A URL slug is required");
    if (isNew && all.some((x) => x.slug === slug)) return toast.error("That slug is already used");
    const cleaned: Service = {
      ...form,
      id: slug,
      slug,
      includes: form.includes.filter((i) => i.en.trim() || i.bn.trim()),
      benefits: form.benefits.filter((b) => b.title.en.trim() || b.title.bn.trim()),
      audience: form.audience.filter((a) => a.en.trim() || a.bn.trim()),
      updatedAt: new Date().toISOString(),
    };
    await db.put("services", cleaned);
    await db.logActivity(user?.email ?? "system", `${isNew ? "Created" : "Updated"} service`, cleaned.name.en);
    toast.success(`Service ${isNew ? "created" : "saved"}`);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader><DialogTitle>{isNew ? "New service" : `Edit ${service?.name.en}`}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <BiField label="Name" value={form.name} onChange={(v) => set({ name: v })} />
          <BiField label="Group" value={form.group} onChange={(v) => set({ group: v })} hint="Section heading and filter chip, for example Network and Infrastructure." />
          <BiField label="One-line tagline" value={form.tagline} onChange={(v) => set({ tagline: v })} />
          <BiField label="Summary" value={form.summary} rows={4} onChange={(v) => set({ summary: v })} />
          <BiList label="What is included" items={form.includes} onChange={(v) => set({ includes: v })} addLabel="Add item" />
          <BiPairList label="Benefits" items={form.benefits} keys={["title", "text"]} labels={["Benefit title", "Benefit text"]} onChange={(v) => set({ benefits: v })} addLabel="Add benefit" />
          <BiList label="Who it is for" items={form.audience} onChange={(v) => set({ audience: v })} addLabel="Add audience" />

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="sv-slug">URL slug</Label>
              <Input id="sv-slug" value={form.slug} disabled={!isNew} onChange={(e) => set({ slug: e.target.value })} placeholder={slugify(form.name.en) || "auto from name"} />
              <p className="text-[11px] text-muted-foreground">/services/{isNew ? slugify(form.slug || form.name.en) || "…" : form.slug}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sv-icon">Icon</Label>
              <select id="sv-icon" value={form.icon} onChange={(e) => set({ icon: e.target.value })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                {ICON_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sv-price">Starting price in BDT (optional)</Label>
              <Input id="sv-price" type="number" min={0} value={form.startingPrice ?? ""} onChange={(e) => set({ startingPrice: e.target.value === "" ? undefined : Number(e.target.value) })} placeholder="Contract for price" />
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={form.published} onCheckedChange={(v) => set({ published: v })} /> Published</label>
            <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={form.featured} onCheckedChange={(v) => set({ featured: v })} /> Featured (home page and footer)</label>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sv-mt">SEO title (English, optional)</Label>
            <Input id="sv-mt" value={form.metaTitle ?? ""} onChange={(e) => set({ metaTitle: e.target.value || undefined })} maxLength={70} />
            <p className="text-[11px] text-muted-foreground">{(form.metaTitle ?? "").length}/70. Empty uses the service name.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sv-md">SEO description (English, optional)</Label>
            <Textarea id="sv-md" value={form.metaDescription ?? ""} onChange={(e) => set({ metaDescription: e.target.value || undefined })} rows={3} maxLength={170} />
            <p className="text-[11px] text-muted-foreground">{(form.metaDescription ?? "").length}/170. Empty uses the start of the summary.</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
