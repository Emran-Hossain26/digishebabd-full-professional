// FAQs admin — CRUD + reorder for the FAQ page & homepage section.

import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, HelpCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { db, useData } from "@/data/store";
import { uid } from "@/data/ids";
import type { Faq } from "@/data/types";

export function FaqsAdmin() {
  const faqs = useData("faqs");
  const [editing, setEditing] = useState<Faq | "new" | null>(null);
  const sorted = [...faqs].sort((a, b) => a.order - b.order);

  const move = async (f: Faq, dir: -1 | 1) => {
    const idx = sorted.findIndex((x) => x.id === f.id);
    const other = sorted[idx + dir];
    if (!other) return;
    await db.patch("faqs", f.id, { order: other.order });
    await db.patch("faqs", other.id, { order: f.order });
  };

  return (
    <div>
      <AdminPageHeader
        title="FAQs"
        subtitle={`${faqs.filter((f) => f.active).length} active — shown on the FAQ page & homepage`}
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> New FAQ</Button>}
      />

      <div className="space-y-2.5">
        {sorted.map((f, i) => (
          <Card key={f.id} className="pt-4">
            <CardContent className="flex items-start gap-3">
              <div className="flex flex-col gap-0.5">
                <Button variant="ghost" size="icon" className="h-7 w-7" disabled={i === 0} onClick={() => move(f, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" disabled={i === sorted.length - 1} onClick={() => move(f, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></Button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-bold"><HelpCircle className="h-4 w-4 shrink-0 text-primary" /> {f.q}</p>
                <p className="mt-1 line-clamp-2 pl-6 text-sm text-muted-foreground">{f.a}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Switch checked={f.active} onCheckedChange={async (v) => db.patch("faqs", f.id, { active: v })} aria-label="Toggle FAQ" />
                <div className="flex gap-0.5">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditing(f)} aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
                  <ConfirmButton
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onConfirm={async () => { await db.remove("faqs", f.id); toast.success("FAQ deleted"); }}
                    title="Delete this FAQ?"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </ConfirmButton>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {editing && <FaqDialog faq={editing === "new" ? null : editing} nextOrder={faqs.length + 1} onClose={() => setEditing(null)} />}
    </div>
  );
}

function FaqDialog({ faq, nextOrder, onClose }: { faq: Faq | null; nextOrder: number; onClose: () => void }) {
  const isNew = faq === null;
  const [form, setForm] = useState<Faq>(faq ?? { id: uid("faq"), q: "", a: "", order: nextOrder, active: true });

  const save = async () => {
    if (form.q.trim().length < 5) return toast.error("Question too short");
    if (form.a.trim().length < 5) return toast.error("Answer too short");
    await db.put("faqs", { ...form, q: form.q.trim(), a: form.a.trim() });
    toast.success("FAQ saved");
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{isNew ? "New FAQ" : "Edit FAQ"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Question *</Label>
            <Input value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Answer *</Label>
            <Textarea value={form.a} onChange={(e) => setForm({ ...form, a: e.target.value })} rows={4} />
          </div>
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} /> Visible to customers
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
