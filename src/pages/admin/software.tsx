// Software admin — every software card, page, module, price and FAQ in both languages.
// Leave a plan price empty and the public site shows "Contract for price".

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Copy, ExternalLink, Eye, EyeOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { DemoUploader } from "@/components/admin/demo-uploader";
import { BiField, BiList, BiPairList, emptyBi } from "@/components/admin/bi-field";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { ICON_KEYS, Icon } from "@/lib/icons";
import { hasPrice, sortSoftware, softwareUrl, STATUS_LABEL, demoHref } from "@/lib/software";
import { fileToSmallImage } from "@/lib/image-file";
import { getGallery, saveGallery } from "@/data/gallery";
import type { Software, SoftwarePlan } from "@/data/types";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const blank = (order: number): Software => ({
  id: "",
  slug: "",
  name: emptyBi(),
  category: emptyBi(),
  tagline: emptyBi(),
  summary: emptyBi(),
  problem: emptyBi(),
  marketValue: emptyBi(),
  modules: [{ name: emptyBi(), desc: emptyBi() }],
  benefits: [],
  audience: [],
  techStack: [],
  faqs: [],
  plans: [
    { id: "p1", label: { en: "Licence + installation", bn: "লাইসেন্স ও ইনস্টলেশন" }, billing: "one-time", features: [] },
    { id: "p2", label: { en: "Hosted subscription", bn: "হোস্টেড সাবস্ক্রিপশন" }, billing: "monthly", features: [], highlight: true },
  ],
  demoUrl: "",
  projectPath: "",
  icon: "box",
  status: "operational",
  published: false,
  featured: false,
  order: order,
  updatedAt: new Date().toISOString(),
});

export function SoftwareAdmin() {
  const software = useData("software");
  const { user } = useAuth();
  const [editing, setEditing] = useState<Software | "new" | null>(null);
  const sorted = sortSoftware(software);
  const actor = user?.email ?? "system";

  const patch = async (s: Software, p: Partial<Software>, msg: string) => {
    await db.patch("software", s.id, { ...p, updatedAt: new Date().toISOString() });
    await db.logActivity(actor, msg, s.name.en);
  };

  const move = async (s: Software, dir: -1 | 1) => {
    const idx = sorted.findIndex((x) => x.id === s.id);
    const other = sorted[idx + dir];
    if (!other) return;
    await db.patch("software", s.id, { order: other.order });
    await db.patch("software", other.id, { order: s.order });
  };

  const duplicate = async (s: Software) => {
    let slug = `${s.slug}-copy`;
    while (software.some((x) => x.slug === slug)) slug += "-2";
    const copy: Software = { ...structuredClone(s), id: slug, slug, name: { en: `${s.name.en} (copy)`, bn: `${s.name.bn} (কপি)` }, published: false, featured: false, order: software.length + 1, updatedAt: new Date().toISOString() };
    await db.put("software", copy);
    await db.logActivity(actor, "Duplicated software", s.name.en);
    toast.success("Duplicated as an unpublished draft");
  };

  const remove = async (s: Software) => {
    await db.remove("software", s.id);
    await db.logActivity(actor, "Deleted software", s.name.en);
    toast.success("Software deleted");
  };

  return (
    <div>
      <AdminPageHeader
        title="Software"
        subtitle={`${software.filter((s) => s.published).length} published of ${software.length} · edit cards, modules, prices, FAQs and demo links`}
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> New software</Button>}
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
                  <p className="text-xs text-muted-foreground">
                    {s.category.en} · {s.modules.length} modules · {STATUS_LABEL[s.status].en} ·{" "}
                    {s.plans.some(hasPrice) ? "priced" : "contract for price"}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  Published
                  <Switch checked={s.published} onCheckedChange={(v) => patch(s, { published: v }, v ? "Published software" : "Unpublished software")} aria-label={`Publish ${s.name.en}`} />
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  Featured
                  <Switch checked={s.featured} onCheckedChange={(v) => patch(s, { featured: v }, "Changed featured flag")} aria-label={`Feature ${s.name.en}`} />
                </label>
                <div className="flex items-center gap-0.5">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => move(s, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => move(s, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
                  {s.published ? (
                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild><a href={softwareUrl(s)} target="_blank" rel="noopener" aria-label="View on site"><Eye className="h-4 w-4" /></a></Button>
                  ) : (
                    <Button variant="ghost" size="icon" className="h-8 w-8" disabled aria-label="Not published"><EyeOff className="h-4 w-4" /></Button>
                  )}
                  {s.demoUrl && (
                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild><a href={demoHref(s)} target="_blank" rel="noopener" aria-label="Open demo"><ExternalLink className="h-4 w-4" /></a></Button>
                  )}
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => duplicate(s)} aria-label="Duplicate"><Copy className="h-4 w-4" /></Button>
                  <Button variant="outline" size="sm" className="ml-1" onClick={() => setEditing(s)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                  <ConfirmButton
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    title={`Delete "${s.name.en}"?`}
                    description="The software page and its demo link will disappear from the site. This cannot be undone."
                    onConfirm={() => remove(s)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </ConfirmButton>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {sorted.length === 0 && <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">No software yet. Add the first one.</p>}
      </div>

      {editing && <SoftwareDialog software={editing === "new" ? null : editing} nextOrder={software.length + 1} onClose={() => setEditing(null)} />}
    </div>
  );
}

function SoftwareDialog({ software, nextOrder, onClose }: { software: Software | null; nextOrder: number; onClose: () => void }) {
  const { user } = useAuth();
  const all = useData("software");
  const isNew = software === null;
  const [form, setForm] = useState<Software>(software ? structuredClone(software) : blank(nextOrder));
  // Screenshots are stored apart from the software row (keeps the site's first load fast).
  const [gallery, setGallery] = useState<string[] | null>(isNew ? [] : null);
  useEffect(() => {
    if (!software) return;
    getGallery(software.id)
      .then((g) => setGallery(g.length > 0 ? g : (software.gallery ?? [])))
      .catch(() => setGallery(software.gallery ?? []));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [tech, setTech] = useState((software?.techStack ?? []).join(", "));
  const set = (p: Partial<Software>) => setForm((f) => ({ ...f, ...p }));

  const save = async () => {
    const slug = isNew ? slugify(form.slug || form.name.en) : form.slug;
    if (!form.name.en.trim()) return toast.error("English name is required");
    if (!form.name.bn.trim()) return toast.error("Bangla name is required");
    if (!slug) return toast.error("A URL slug is required");
    if (isNew && all.some((x) => x.slug === slug)) return toast.error("That slug is already used");
    const cleaned: Software = {
      ...form,
      id: slug,
      slug,
      modules: form.modules.filter((m) => m.name.en.trim() || m.name.bn.trim()),
      techStack: tech.split(",").map((t) => t.trim()).filter(Boolean),
      projectPath: form.projectPath?.trim() || undefined,
      demoUrl: form.demoUrl.trim(),
      gallery: undefined,
      updatedAt: new Date().toISOString(),
    };
    if (gallery !== null) {
      try {
        await saveGallery(slug, gallery);
      } catch (e) {
        return toast.error(`Screenshots not saved: ${e instanceof Error ? e.message : "error"}`);
      }
    } else cleaned.gallery = software?.gallery;
    await db.put("software", cleaned);
    await db.logActivity(user?.email ?? "system", `${isNew ? "Created" : "Updated"} software`, cleaned.name.en);
    toast.success(`Software ${isNew ? "created" : "saved"}`);
    onClose();
  };

  const setPlan = (i: number, p: Partial<SoftwarePlan>) => set({ plans: form.plans.map((x, k) => (k === i ? { ...x, ...p } : x)) });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader><DialogTitle>{isNew ? "New software" : `Edit ${software?.name.en}`}</DialogTitle></DialogHeader>

        <Tabs defaultValue="basics">
          <TabsList className="flex h-auto flex-wrap">
            <TabsTrigger value="basics">Basics</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="modules">Modules ({form.modules.length})</TabsTrigger>
            <TabsTrigger value="pricing">Pricing</TabsTrigger>
            <TabsTrigger value="faq">FAQs ({form.faqs.length})</TabsTrigger>
            <TabsTrigger value="images">Images ({(gallery ?? []).length})</TabsTrigger>
            <TabsTrigger value="links">Demo, SEO and notes</TabsTrigger>
          </TabsList>

          <TabsContent value="basics" className="mt-4 space-y-4">
            <BiField label="Name" value={form.name} onChange={(v) => set({ name: v })} />
            <BiField label="Category" value={form.category} onChange={(v) => set({ category: v })} hint="Used for the filter chips on the Software page." />
            <BiField label="One-line tagline" value={form.tagline} onChange={(v) => set({ tagline: v })} />
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="sw-slug">URL slug</Label>
                <Input id="sw-slug" value={form.slug} disabled={!isNew} onChange={(e) => set({ slug: e.target.value })} placeholder={slugify(form.name.en) || "auto from name"} />
                <p className="text-[11px] text-muted-foreground">/software/{isNew ? slugify(form.slug || form.name.en) || "…" : form.slug}</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sw-icon">Icon</Label>
                <select id="sw-icon" value={form.icon} onChange={(e) => set({ icon: e.target.value })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                  {ICON_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sw-status">Status</Label>
                <select id="sw-status" value={form.status} onChange={(e) => set({ status: e.target.value as Software["status"] })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                  {(Object.keys(STATUS_LABEL) as Software["status"][]).map((k) => <option key={k} value={k}>{STATUS_LABEL[k].en}</option>)}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={form.published} onCheckedChange={(v) => set({ published: v })} /> Published</label>
              <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={form.featured} onCheckedChange={(v) => set({ featured: v })} /> Featured</label>
            </div>
          </TabsContent>

          <TabsContent value="content" className="mt-4 space-y-4">
            <BiField label="Summary (what it is)" value={form.summary} rows={4} onChange={(v) => set({ summary: v })} />
            <BiField label="The problem it solves" value={form.problem} rows={3} onChange={(v) => set({ problem: v })} />
            <BiField label="Why it matters (market value)" value={form.marketValue} rows={4} onChange={(v) => set({ marketValue: v })} hint="Explain why a buyer needs this. Avoid invented statistics." />
            <BiPairList label="Benefits" items={form.benefits} keys={["title", "text"]} labels={["Benefit title", "Benefit text"]} onChange={(v) => set({ benefits: v })} addLabel="Add benefit" />
            <BiList label="Who it is for" items={form.audience} onChange={(v) => set({ audience: v })} addLabel="Add audience" />
            <div className="space-y-1.5">
              <Label htmlFor="sw-tech">Built with (comma separated)</Label>
              <Input id="sw-tech" value={tech} onChange={(e) => setTech(e.target.value)} placeholder="Laravel, MySQL, Redis" />
            </div>
          </TabsContent>

          <TabsContent value="modules" className="mt-4">
            <BiPairList label="Modules" items={form.modules} keys={["name", "desc"]} labels={["Module name", "What it does"]} onChange={(v) => set({ modules: v })} addLabel="Add module" />
          </TabsContent>

          <TabsContent value="pricing" className="mt-4 space-y-4">
            <p className="text-sm text-muted-foreground">Leave the price empty to show "Contract for price" on the site.</p>
            {form.plans.map((p, i) => (
              <div key={p.id} className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground">Plan {i + 1}</span>
                  <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => set({ plans: form.plans.filter((_, k) => k !== i) })}><Trash2 className="h-3.5 w-3.5" /> Remove</Button>
                </div>
                <BiField label={`Plan ${i + 1} name`} value={p.label} onChange={(v) => setPlan(i, { label: v })} />
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`pp-${i}`}>Price in BDT (optional)</Label>
                    <Input id={`pp-${i}`} type="number" min={0} value={p.price ?? ""} onChange={(e) => setPlan(i, { price: e.target.value === "" ? undefined : Number(e.target.value) })} placeholder="Contract for price" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`pb-${i}`}>Billing</Label>
                    <select id={`pb-${i}`} value={p.billing} onChange={(e) => setPlan(i, { billing: e.target.value as SoftwarePlan["billing"] })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                      <option value="one-time">One-time</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                  <label className="flex items-end gap-2 pb-2 text-sm font-semibold"><Switch checked={!!p.highlight} onCheckedChange={(v) => setPlan(i, { highlight: v })} /> Highlight</label>
                </div>
                <BiList label="Included" items={p.features} onChange={(v) => setPlan(i, { features: v })} addLabel="Add item" />
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => set({ plans: [...form.plans, { id: `p${Date.now().toString(36)}`, label: emptyBi(), billing: "one-time", features: [] }] })}><Plus className="h-3.5 w-3.5" /> Add plan</Button>
          </TabsContent>

          <TabsContent value="faq" className="mt-4">
            <BiPairList label="Questions" items={form.faqs} keys={["q", "a"]} labels={["Question", "Answer"]} onChange={(v) => set({ faqs: v })} addLabel="Add question" />
          </TabsContent>

          <TabsContent value="images" className="mt-4 space-y-4">
            {gallery === null ? <p className="text-sm text-muted-foreground">Loading…</p> : <GalleryEditor images={gallery} onChange={setGallery} />}
          </TabsContent>

          <TabsContent value="links" className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label>Demo file (mockup.html)</Label>
              <DemoUploader softwareId={software?.id ?? ""} saved={!isNew} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sw-demo">Demo address (optional)</Label>
              <Input id="sw-demo" value={form.demoUrl} onChange={(e) => set({ demoUrl: e.target.value })} placeholder={`/demos/${form.slug || "software-name"}.html`} />
              <p className="text-[11px] text-muted-foreground">Leave it as is when you upload a file above. An https:// address here sends visitors to that site instead. Any value switches the Live demo button on.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sw-mt">SEO title (English, optional)</Label>
              <Input id="sw-mt" value={form.metaTitle ?? ""} onChange={(e) => set({ metaTitle: e.target.value || undefined })} maxLength={70} />
              <p className="text-[11px] text-muted-foreground">{(form.metaTitle ?? "").length}/70. Empty uses the software name.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sw-md">SEO description (English, optional)</Label>
              <Textarea id="sw-md" value={form.metaDescription ?? ""} onChange={(e) => set({ metaDescription: e.target.value || undefined })} rows={3} maxLength={170} />
              <p className="text-[11px] text-muted-foreground">{(form.metaDescription ?? "").length}/170. Empty uses the start of the summary.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sw-path">Source project path (private note, never shown on the site)</Label>
              <Input id="sw-path" value={form.projectPath ?? ""} onChange={(e) => set({ projectPath: e.target.value })} placeholder="D:\PROJECTS VAULTS\..." />
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Screenshots shown on the software page: upload pictures (shrunk to 1280px) or paste image links. */
function GalleryEditor({ images, onChange }: { images: string[]; onChange: (v: string[]) => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const added: string[] = [];
      for (const f of Array.from(files)) added.push(await fileToSmallImage(f));
      onChange([...images, ...added]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= images.length) return;
    const next = [...images];
    const t = next[i];
    next[i] = next[j]!;
    next[j] = t!;
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">Shown as a Screenshots section on the software page. The first picture is the large preview. Uploaded pictures are shrunk to 1280px wide to keep the site fast.</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-semibold hover:bg-accent">
          <Plus className="h-4 w-4" /> {busy ? "Adding…" : "Upload pictures"}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
        </label>
        <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="or paste an image link https://…" className="max-w-sm" />
        <Button type="button" variant="outline" disabled={!/^https?:\/\//.test(url.trim())} onClick={() => { onChange([...images, url.trim()]); setUrl(""); }}>Add link</Button>
      </div>
      {images.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No screenshots yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-3">
          {images.map((src, i) => (
            <li key={src.slice(-40) + i} className="overflow-hidden rounded-lg border border-border">
              <img src={src} alt={`Screenshot ${i + 1}`} className="h-28 w-full object-cover" />
              <div className="flex items-center justify-between gap-1 p-1.5">
                <span className="text-xs text-muted-foreground">{i + 1}</span>
                <span className="flex">
                  <Button type="button" variant="ghost" size="icon" className="h-7 w-7" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-3.5 w-3.5" /></Button>
                  <Button type="button" variant="ghost" size="icon" className="h-7 w-7" aria-label="Move later" disabled={i === images.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-3.5 w-3.5" /></Button>
                  <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" aria-label="Remove" onClick={() => onChange(images.filter((_, k) => k !== i))}><Trash2 className="h-3.5 w-3.5" /></Button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
