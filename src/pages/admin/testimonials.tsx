// Testimonials admin — CRUD for homepage social proof.

import { useState } from "react";
import { toast } from "sonner";
import { MessageSquareQuote, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { StarRating } from "@/components/site/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { uid } from "@/data/ids";
import type { Testimonial } from "@/data/types";

export function TestimonialsAdmin() {
  const testimonials = useData("testimonials");
  const { user } = useAuth();
  const [editing, setEditing] = useState<Testimonial | "new" | null>(null);

  const remove = async (t: Testimonial) => {
    await db.remove("testimonials", t.id);
    toast.success("Testimonial removed");
  };

  return (
    <div>
      <AdminPageHeader
        title="Testimonials"
        subtitle={`${testimonials.filter((t) => t.active).length} showing on the homepage`}
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Add testimonial</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((t) => (
          <Card key={t.id} className="pt-5">
            <CardContent>
              <div className="flex items-start justify-between">
                <StarRating value={t.rating} size="h-3.5 w-3.5" />
                <Switch checked={t.active} onCheckedChange={async (v) => { await db.patch("testimonials", t.id, { active: v }); }} aria-label="Toggle visibility" />
              </div>
              <p className="mt-2 line-clamp-4 text-sm text-muted-foreground">"{t.text}"</p>
              <p className="mt-3 text-sm font-bold">{t.name}</p>
              {t.role && <p className="text-xs text-muted-foreground">{t.role}</p>}
              <div className="mt-3 flex justify-end gap-1">
                <Button variant="ghost" size="sm" className="h-8" onClick={() => setEditing(t)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                <ConfirmButton
                  variant="ghost"
                  size="sm"
                  className="h-8 text-destructive hover:text-destructive"
                  onConfirm={() => remove(t)}
                  title={`Delete testimonial from ${t.name}?`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </ConfirmButton>
              </div>
            </CardContent>
          </Card>
        ))}
        {testimonials.length === 0 && (
          <Card className="pt-6 sm:col-span-2 lg:col-span-3">
            <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
              <MessageSquareQuote className="h-8 w-8 text-muted-foreground" />
              <p className="font-bold">No testimonials yet</p>
            </CardContent>
          </Card>
        )}
      </div>

      {editing && <TestimonialDialog testimonial={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function TestimonialDialog({ testimonial, onClose }: { testimonial: Testimonial | null; onClose: () => void }) {
  const { user } = useAuth();
  const isNew = testimonial === null;
  const [form, setForm] = useState<Testimonial>(
    testimonial ?? { id: uid("tst"), name: "", role: "", rating: 5, text: "", active: true },
  );

  const save = async () => {
    if (form.name.trim().length < 2) return toast.error("Name required");
    if (form.text.trim().length < 10) return toast.error("Testimonial text too short");
    await db.put("testimonials", { ...form, name: form.name.trim(), role: form.role?.trim() || undefined, text: form.text.trim() });
    await db.logActivity(user?.email ?? "system", `${isNew ? "Added" : "Updated"} testimonial from ${form.name}`);
    toast.success("Testimonial saved");
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{isNew ? "Add testimonial" : "Edit testimonial"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Customer name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Role / place (optional)</Label>
              <Input value={form.role ?? ""} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Student, Dhaka" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Rating</Label>
            <Select value={String(form.rating)} onValueChange={(v) => setForm({ ...form, rating: Number(v) as 1 | 2 | 3 | 4 | 5 })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {[5, 4, 3, 2, 1].map((n) => <SelectItem key={n} value={String(n)}>{n} star{n > 1 ? "s" : ""}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Quote *</Label>
            <Textarea value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} rows={4} />
          </div>
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} /> Show on homepage
          </Label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
