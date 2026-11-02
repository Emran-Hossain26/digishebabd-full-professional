// Products admin — full CRUD: multi-plan editor, images, features,
// featured/deal flags, stock, duplicate, bulk activate/deactivate.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ProductArt } from "@/components/site/product-art";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { uid } from "@/data/ids";
import { tk } from "@/lib/format";
import { minPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Plan, Product } from "@/data/types";

const GRADIENTS = [
  "from-primary to-deep", "from-deep to-primary", "from-sale to-primary",
  "from-primary to-star", "from-star to-primary", "from-sale to-star",
  "from-deep to-sale", "from-star to-deep", "from-primary to-accent",
];

export function ProductsAdmin() {
  const products = useData("products");
  const categories = useData("categories");
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const needle = q.toLowerCase().trim();
    return products
      .filter((p) => (cat === "all" || p.category === cat))
      .filter((p) => !needle || `${p.name} ${p.brand} ${p.short}`.toLowerCase().includes(needle))
      .sort((a, b) => b.popularity - a.popularity);
  }, [products, q, cat]);

  const remove = async (p: Product) => {
    await db.remove("products", p.id);
    await db.logActivity(user?.email ?? "system", `Deleted product ${p.name}`);
    toast.success(`${p.name} deleted`);
  };

  const duplicate = async (p: Product) => {
    const copy: Product = { ...structuredClone(p), id: uid("prod"), name: `${p.name} (copy)`, addedAt: new Date().toISOString().slice(0, 10), popularity: 50 };
    await db.put("products", copy);
    toast.success("Product duplicated — edit and save");
    setEditing(copy);
  };

  const toggleStock = async (p: Product, v: boolean) => {
    await db.patch("products", p.id, { inStock: v });
  };

  const bulk = async (action: "activate" | "deactivate") => {
    for (const id of selectedIds) {
      await db.patch("products", id, { inStock: action === "activate" });
    }
    await db.logActivity(user?.email ?? "system", `Bulk ${action} on ${selectedIds.size} products`);
    toast.success(`${selectedIds.size} product(s) ${action === "activate" ? "in stock" : "out of stock"}`);
    setSelectedIds(new Set());
  };

  return (
    <div>
      <AdminPageHeader
        title="Products"
        subtitle={`${products.length} products · ${products.filter((p) => !p.inStock).length} out of stock`}
        actions={
          <Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> New product</Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="pl-9" />
        </div>
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => <SelectItem key={c.id} value={c.name}>{c.icon} {c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5">
            <span className="text-xs font-bold">{selectedIds.size} selected</span>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => bulk("activate")}>Mark in stock</Button>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => bulk("deactivate")}>Mark out of stock</Button>
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setSelectedIds(new Set())}>Clear</Button>
          </div>
        )}
      </div>

      <Card className="pt-0">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-3"><Checkbox
                    checked={filtered.length > 0 && filtered.every((p) => selectedIds.has(p.id))}
                    onCheckedChange={(v) => setSelectedIds(v ? new Set(filtered.map((p) => p.id)) : new Set())}
                    aria-label="Select all"
                  /></th>
                  <th className="px-3 py-3">Product</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Plans</th>
                  <th className="px-3 py-3 text-right">From</th>
                  <th className="px-3 py-3">Flags</th>
                  <th className="px-3 py-3">In stock</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b transition last:border-0 hover:bg-muted/40">
                    <td className="px-3 py-2.5">
                      <Checkbox
                        checked={selectedIds.has(p.id)}
                        onCheckedChange={(v) => {
                          const next = new Set(selectedIds);
                          if (v) next.add(p.id);
                          else next.delete(p.id);
                          setSelectedIds(next);
                        }}
                        aria-label={`Select ${p.name}`}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <ProductArt product={p} className="h-10 w-10 shrink-0 rounded-lg" iconSize="text-xs" showName={false} />
                        <div className="min-w-0">
                          <p className="max-w-52 truncate font-bold">{p.name}</p>
                          <p className="text-xs text-muted-foreground">{p.brand} · {p.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{p.category}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{p.plans.map((pl) => pl.label).join(", ")}</td>
                    <td className="px-3 py-2.5 text-right font-extrabold">{tk(minPrice(p.plans))}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-1">
                        {p.featured && <Badge variant="secondary" className="text-[10px]">Featured</Badge>}
                        {p.deal && <Badge className="bg-star text-deep text-[10px] hover:bg-star">Deal</Badge>}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Switch checked={p.inStock} onCheckedChange={(v) => toggleStock(p, v)} aria-label={`Toggle stock for ${p.name}`} />
                      {p.stock !== undefined && <span className="ml-1 text-[10px] text-muted-foreground">({p.stock})</span>}
                      {p.autoStock && <span className="text-[10px] font-bold text-primary">pool</span>}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-0.5">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => duplicate(p)} aria-label={`Duplicate ${p.name}`}>
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <ConfirmButton
                          onConfirm={() => remove(p)}
                          title={`Delete ${p.name}?`}
                          description="This permanently removes the product from the catalog. Past orders keep their records."
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">No products match. Try another search.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {editing && (
        <ProductDialog
          product={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

type SaleWindow = { price: number; startsAt: string; endsAt: string };

function patchSale(sale: SaleWindow | undefined, patch: Partial<SaleWindow>): SaleWindow | undefined {
  const base: SaleWindow = sale ?? {
    price: 0,
    startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
  };
  return { ...base, ...patch };
}

function ProductDialog({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const categories = useData("categories");
  const products = useData("products");
  const { user } = useAuth();
  const isNew = product === null;
  const [form, setForm] = useState<Product>(
    product ?? {
      id: uid("prod"),
      name: "",
      brand: "",
      category: categories[0]?.name ?? "",
      short: "",
      description: "",
      features: [],
      plans: [{ label: "1 Month", price: 199 }],
      images: [],
      gradient: GRADIENTS[0]!,
      inStock: true,
      popularity: 50,
      featured: false,
      deal: false,
      addedAt: new Date().toISOString().slice(0, 10),
    },
  );
  const [featuresText, setFeaturesText] = useState((product?.features ?? []).join("\n"));
  const [imagesText, setImagesText] = useState((product?.images ?? []).join("\n"));

  const setPlan = (i: number, patch: Partial<Plan>) => {
    setForm((f) => ({ ...f, plans: f.plans.map((pl, idx) => (idx === i ? { ...pl, ...patch } : pl)) }));
  };

  const save = async () => {
    if (form.name.trim().length < 3) return toast.error("Product name is too short");
    if (!form.category) return toast.error("Pick a category");
    if (form.plans.length === 0 || form.plans.some((p) => !p.label.trim() || !(p.price > 0)))
      return toast.error("Every plan needs a label and a price above 0");
    const final: Product = {
      ...form,
      name: form.name.trim(),
      brand: form.brand.trim() || "Generic",
      short: form.short.trim(),
      description: form.description.trim(),
      features: featuresText.split("\n").map((s) => s.trim()).filter(Boolean),
      images: imagesText.split("\n").map((s) => s.trim()).filter(Boolean),
      plans: form.plans.map((p) => ({ ...p, label: p.label.trim(), price: Math.max(0, Math.round(p.price)), old: p.old && p.old > p.price ? p.old : undefined })),
    };
    await db.put("products", final);
    await db.logActivity(user?.email ?? "system", `${isNew ? "Created" : "Updated"} product ${final.name}`);
    toast.success(`${final.name} ${isNew ? "created" : "updated"}`);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? "New product" : `Edit ${form.name}`}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Product name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Windows 11 Pro" />
            </div>
            <div className="space-y-1.5">
              <Label>Brand</Label>
              <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. Microsoft" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Category *</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => <SelectItem key={c.id} value={c.name}>{c.icon} {c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Popularity (0–100)</Label>
              <Input type="number" min={0} max={100} value={form.popularity} onChange={(e) => setForm({ ...form, popularity: Math.max(0, Math.min(100, Number(e.target.value))) })} />
            </div>
            <div className="space-y-1.5">
              <Label>Card art style</Label>
              <Select value={form.gradient} onValueChange={(v) => setForm({ ...form, gradient: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GRADIENTS.map((g) => (
                    <SelectItem key={g} value={g}><span className={`inline-block h-4 w-8 rounded bg-gradient-to-br ${g}`} /></SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Short tagline (shown on cards)</Label>
            <Input value={form.short} onChange={(e) => setForm({ ...form, short: e.target.value })} placeholder="e.g. Genuine lifetime retail key" />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Features (one per line)</Label>
              <Textarea value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} rows={4} placeholder={"Lifetime license\n1 PC\nInstant delivery"} />
            </div>
            <div className="space-y-1.5">
              <Label>Image URLs (one per line, optional)</Label>
              <Textarea value={imagesText} onChange={(e) => setImagesText(e.target.value)} rows={4} placeholder="https://…/box.png" />
            </div>
          </div>

          {/* Business fields (F1/F4/F11/F13/F16/F29/F8) */}
          <div className="space-y-3 rounded-xl border border-border p-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Business settings</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Your cost / unit ৳ (profit reports)</Label>
                <Input type="number" min={0} value={form.cost ?? ""} onChange={(e) => setForm({ ...form, cost: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="space-y-1.5">
                <Label>Stock quantity (empty = ∞)</Label>
                <Input type="number" min={0} value={form.stock ?? ""} onChange={(e) => setForm({ ...form, stock: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="space-y-1.5">
                <Label>Video URL (YouTube)</Label>
                <Input value={form.videoUrl ?? ""} onChange={(e) => setForm({ ...form, videoUrl: e.target.value || undefined })} placeholder="https://youtube.com/watch?v=…" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Flash sale ৳</Label>
                <Input type="number" min={0} value={form.sale?.price ?? ""} onChange={(e) => setForm({ ...form, sale: patchSale(form.sale, { price: Number(e.target.value) }) })} />
              </div>
              <div className="space-y-1.5">
                <Label>Sale starts</Label>
                <Input type="date" value={form.sale?.startsAt.slice(0, 10) ?? ""} onChange={(e) => setForm({ ...form, sale: patchSale(form.sale, { startsAt: new Date(e.target.value).toISOString() }) })} />
              </div>
              <div className="space-y-1.5">
                <Label>Sale ends</Label>
                <Input type="date" value={form.sale?.endsAt.slice(0, 10) ?? ""} onChange={(e) => setForm({ ...form, sale: patchSale(form.sale, { endsAt: new Date(e.target.value + "T23:59:59").toISOString() }) })} />
              </div>
              <Label className="flex items-center gap-2 pt-5 text-sm font-medium">
                <Switch checked={!!form.autoStock} onCheckedChange={(v) => setForm({ ...form, autoStock: v })} /> Auto-stock from key pool
              </Label>
            </div>
            <div className="space-y-1.5">
              <Label>Cross-sell: frequently bought together (pick up to 3)</Label>
              <div className="flex flex-wrap gap-1.5">
                {products.filter((x) => x.id !== form.id).slice(0, 12).map((x) => {
                  const on = (form.crossSell ?? []).includes(x.id);
                  return (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => {
                        const cur = form.crossSell ?? [];
                        const next = on ? cur.filter((c) => c !== x.id) : [...cur, x.id].slice(-3);
                        setForm({ ...form, crossSell: next.length ? next : undefined });
                      }}
                      className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold transition", on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50")}
                    >
                      {x.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <Switch checked={!!form.isBundle} onCheckedChange={(v) => setForm({ ...form, isBundle: v, bundleItems: v ? form.bundleItems ?? [] : undefined })} /> This is a bundle / combo product
            </Label>
            {form.isBundle && (
              <div className="space-y-1.5">
                <Label>Bundle contains (pick products)</Label>
                <div className="flex flex-wrap gap-1.5">
                  {products.filter((x) => x.id !== form.id).slice(0, 12).map((x) => {
                    const on = (form.bundleItems ?? []).some((b) => b.productId === x.id);
                    return (
                      <button
                        key={x.id}
                        type="button"
                        onClick={() => {
                          const cur = form.bundleItems ?? [];
                          const next = on ? cur.filter((b) => b.productId !== x.id) : [...cur, { productId: x.id, qty: 1 }];
                          setForm({ ...form, bundleItems: next });
                        }}
                        className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold transition", on ? "border-star bg-star text-deep" : "border-border hover:border-star/50")}
                      >
                        {x.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Plans editor */}
          <div className="space-y-2">
            <Label>Plans & pricing *</Label>
            {form.plans.map((p, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2 rounded-xl border border-border p-2.5">
                <div className="min-w-32 flex-1">
                  <Label className="text-xs text-muted-foreground">Label</Label>
                  <Input value={p.label} onChange={(e) => setPlan(i, { label: e.target.value })} placeholder="1 Year" />
                </div>
                <div className="w-28">
                  <Label className="text-xs text-muted-foreground">Price ৳</Label>
                  <Input type="number" min={0} value={p.price} onChange={(e) => setPlan(i, { price: Number(e.target.value) })} />
                </div>
                <div className="w-28">
                  <Label className="text-xs text-muted-foreground">Old ৳ (opt.)</Label>
                  <Input type="number" min={0} value={p.old ?? ""} onChange={(e) => setPlan(i, { old: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive"
                  disabled={form.plans.length <= 1}
                  onClick={() => setForm((f) => ({ ...f, plans: f.plans.filter((_, idx) => idx !== i) }))}
                  aria-label="Remove plan"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setForm((f) => ({ ...f, plans: [...f.plans, { label: "", price: 0 }] }))}
            >
              <Plus className="h-3.5 w-3.5" /> Add plan
            </Button>
          </div>

          <div className="flex flex-wrap gap-6 rounded-xl border border-border p-3">
            {([["inStock", "In stock"], ["featured", "Featured on home"], ["deal", "Hot deal badge"]] as const).map(([key, label]) => (
              <Label key={key} className="flex items-center gap-2 text-sm font-medium">
                <Switch checked={form[key]} onCheckedChange={(v) => setForm({ ...form, [key]: v })} /> {label}
              </Label>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save}><Package className="h-4 w-4" /> {isNew ? "Create product" : "Save changes"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
