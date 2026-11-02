// Coupons admin — CRUD with type/value/min-order/expiry/usage-limit.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Tag, TicketPercent, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { uid } from "@/data/ids";
import { formatDate, tk } from "@/lib/format";
import type { Coupon } from "@/data/types";

export function CouponsAdmin() {
  const coupons = useData("coupons");
  const { user } = useAuth();
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);

  const remove = async (c: Coupon) => {
    await db.remove("coupons", c.id);
    await db.logActivity(user?.email ?? "system", `Deleted coupon ${c.code}`);
    toast.success(`Coupon ${c.code} deleted`);
  };

  return (
    <div>
      <AdminPageHeader
        title="Coupons"
        subtitle={`${coupons.filter((c) => c.active).length} active of ${coupons.length} — customers apply these in the cart`}
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> New coupon</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((c) => {
          const expired = c.expiresAt ? new Date(c.expiresAt) < new Date() : false;
          const exhausted = c.usageLimit !== undefined && c.usedCount >= c.usageLimit;
          return (
            <Card key={c.id} className="pt-5">
              <CardContent>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-primary"><TicketPercent className="h-5 w-5" /></span>
                    <div>
                      <p className="font-mono text-base font-extrabold tracking-wide">{c.code}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.type === "percent" ? `${c.value}% off` : `${tk(c.value)} off`} · min {tk(c.minOrder)}
                      </p>
                    </div>
                  </div>
                  <Switch checked={c.active} onCheckedChange={async (v) => { await db.patch("coupons", c.id, { active: v }); toast(v ? `Coupon ${c.code} activated` : `Coupon ${c.code} paused`); }} aria-label="Toggle coupon" />
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {!c.active && <Badge variant="secondary">Paused</Badge>}
                  {expired && <Badge className="bg-destructive text-white hover:bg-destructive">Expired {formatDate(c.expiresAt!)}</Badge>}
                  {exhausted && <Badge className="bg-amber-500 text-white hover:bg-amber-500">Limit reached</Badge>}
                  {c.active && !expired && !exhausted && <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">Active</Badge>}
                  <Badge variant="outline">Used {c.usedCount}{c.usageLimit !== undefined ? `/${c.usageLimit}` : ""}×</Badge>
                </div>

                <div className="mt-3 flex justify-end gap-1">
                  <Button variant="ghost" size="sm" className="h-8" onClick={() => setEditing(c)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                  <ConfirmButton
                    variant="ghost"
                    size="sm"
                    className="h-8 text-destructive hover:text-destructive"
                    onConfirm={() => remove(c)}
                    title={`Delete coupon ${c.code}?`}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </ConfirmButton>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {coupons.length === 0 && (
          <Card className="pt-6 sm:col-span-2 lg:col-span-3">
            <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
              <Tag className="h-8 w-8 text-muted-foreground" />
              <p className="font-bold">No coupons yet</p>
              <p className="text-sm text-muted-foreground">Create WELCOME10-style coupons to boost first orders.</p>
            </CardContent>
          </Card>
        )}
      </div>

      {editing && <CouponDialog coupon={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function CouponDialog({ coupon, onClose }: { coupon: Coupon | null; onClose: () => void }) {
  const coupons = useData("coupons");
  const { user } = useAuth();
  const isNew = coupon === null;
  const [form, setForm] = useState<Coupon>(
    coupon ?? { id: "", code: "", type: "percent", value: 10, minOrder: 0, usedCount: 0, active: true },
  );
  const [expires, setExpires] = useState(coupon?.expiresAt?.slice(0, 10) ?? "");
  const [limit, setLimit] = useState(coupon?.usageLimit?.toString() ?? "");

  const codeTaken = useMemo(
    () => coupons.some((c) => c.code === form.code.trim().toUpperCase() && c.id !== form.id),
    [coupons, form.code, form.id],
  );

  const save = async () => {
    const code = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return toast.error("Code must be 3–20 letters/numbers (e.g. WELCOME10)");
    if (codeTaken) return toast.error("A coupon with this code already exists");
    if (!(form.value > 0)) return toast.error("Value must be above 0");
    if (form.type === "percent" && form.value > 100) return toast.error("Percent can't exceed 100");
    const final: Coupon = {
      ...form,
      id: code,
      code,
      minOrder: Math.max(0, Math.round(form.minOrder)),
      expiresAt: expires || undefined,
      usageLimit: limit ? Math.max(1, Number(limit)) : undefined,
    };
    await db.put("coupons", final);
    await db.logActivity(user?.email ?? "system", `${isNew ? "Created" : "Updated"} coupon ${code}`);
    toast.success(`Coupon ${code} saved`);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{isNew ? "New coupon" : `Edit ${form.code}`}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Code *</Label>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="WELCOME10" className="font-mono uppercase" />
              {codeTaken && <p className="text-xs font-medium text-destructive">Already exists</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as Coupon["type"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">Percent (%)</SelectItem>
                  <SelectItem value="fixed">Fixed (৳)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{form.type === "percent" ? "Discount %" : "Discount ৳"} *</Label>
              <Input type="number" min={1} value={form.value || ""} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
            </div>
            <div className="space-y-1.5">
              <Label>Min order ৳</Label>
              <Input type="number" min={0} value={form.minOrder || ""} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Expires on (optional)</Label>
              <Input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Usage limit (optional)</Label>
              <Input type="number" min={1} value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="∞" />
            </div>
          </div>
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} /> Active — customers can redeem
          </Label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save coupon</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
