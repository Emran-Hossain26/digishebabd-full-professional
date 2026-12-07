// Categories admin — CRUD with icon picker + ordering + product counts.

import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { uid } from "@/data/ids";
import type { Category } from "@/data/types";
import { ICON_KEYS, Icon } from "@/lib/icons";

export function CategoriesAdmin() {
  const categories = useData("categories");
  const products = useData("products");
  const { user } = useAuth();
  const [editing, setEditing] = useState<Category | "new" | null>(null);

  const sorted = [...categories].sort((a, b) => a.order - b.order);

  const remove = async (c: Category) => {
    const used = products.filter((p) => p.category === c.name).length;
    if (used > 0) {
      toast.error(`Can't delete "${c.name}" — ${used} product(s) still use it. Reassign them first.`);
      return;
    }
    await db.remove("categories", c.id);
    await db.logActivity(user?.email ?? "system", `Deleted category ${c.name}`);
    toast.success("Category deleted");
  };

  const move = async (c: Category, dir: -1 | 1) => {
    const idx = sorted.findIndex((x) => x.id === c.id);
    const swapWith = sorted[idx + dir];
    if (!swapWith) return;
    await db.patch("categories", c.id, { order: swapWith.order });
    await db.patch("categories", swapWith.id, { order: c.order });
  };

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        subtitle={`${categories.length} categories · order controls where they appear on the homepage`}
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> New category</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((c) => (
          <Card key={c.id} className="pt-5">
            <CardContent>
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent text-primary"><Icon name={c.icon} fallbackId={c.id} className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{c.name}</p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{c.description ?? "—"}</p>
                  <p className="mt-1 text-xs font-semibold text-primary">{products.filter((p) => p.category === c.name).length} products</p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => move(c, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => move(c, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
              <div className="mt-3 flex justify-end gap-1">
                <Button variant="ghost" size="sm" className="h-8" onClick={() => setEditing(c)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                <ConfirmButton
                  variant="ghost"
                  size="sm"
                  className="h-8 text-destructive hover:text-destructive"
                  onConfirm={() => remove(c)}
                  title={`Delete "${c.name}"?`}
                  description={products.some((p) => p.category === c.name) ? "Products still use this category — the delete will be blocked." : "This removes the category from the shop."}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </ConfirmButton>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {editing && (
        <CategoryDialog category={editing === "new" ? null : editing} nextOrder={categories.length + 1} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

function CategoryDialog({ category, nextOrder, onClose }: { category: Category | null; nextOrder: number; onClose: () => void }) {
  const { user } = useAuth();
  const isNew = category === null;
  const [form, setForm] = useState<Category>(
    category ?? { id: uid("cat"), name: "", icon: "package", description: "", order: nextOrder },
  );

  const save = async () => {
    if (form.name.trim().length < 3) return toast.error("Category name too short");
    await db.put("categories", { ...form, name: form.name.trim(), icon: form.icon || "package" });
    await db.logActivity(user?.email ?? "system", `${isNew ? "Created" : "Updated"} category ${form.name}`);
    toast.success(`Category ${isNew ? "created" : "updated"}`);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{isNew ? "New category" : `Edit ${form.name}`}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-[110px_1fr] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cat-icon">Icon</Label>
              <select
                id="cat-icon"
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                {ICON_KEYS.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Gaming Cards" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description (optional)</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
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
