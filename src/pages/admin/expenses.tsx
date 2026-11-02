// Expenses admin (F19) — track what the business spends, feed net-profit.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader, ConfirmButton, StatCard } from "@/components/admin/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { uid } from "@/data/ids";
import { formatDate, tk } from "@/lib/format";
import type { Expense } from "@/data/types";

const CATEGORIES: Expense["category"][] = ["keys", "ads", "hosting", "tools", "other"];

export function ExpensesAdmin() {
  const expenses = useData("expenses");
  const orders = useData("orders");
  const products = useData("products");
  const { user } = useAuth();
  const [editing, setEditing] = useState<Expense | "new" | null>(null);
  const [month, setMonth] = useState<string>(new Date().toISOString().slice(0, 7));

  const thisMonth = expenses.filter((e) => e.date.startsWith(month));
  const totals = useMemo(() => {
    const by = new Map<string, number>();
    for (const e of thisMonth) by.set(e.category, (by.get(e.category) ?? 0) + e.amount);
    const total = thisMonth.reduce((s, e) => s + e.amount, 0);
    return { by, total };
  }, [thisMonth]);

  // product costs of goods sold this month (F4) + net profit
  const cogs = useMemo(() => {
    let sum = 0;
    for (const o of orders) {
      if (o.status !== "confirmed" && o.status !== "delivered") continue;
      if (!o.createdAt.startsWith(month)) continue;
      for (const it of o.items) {
        const p = products.find((x) => x.id === it.productId);
        sum += (p?.cost ?? 0) * it.qty;
      }
    }
    return sum;
  }, [orders, products, month]);

  const paidRevenue = orders
    .filter((o) => (o.status === "confirmed" || o.status === "delivered") && o.createdAt.startsWith(month))
    .reduce((s, o) => s + o.total, 0);
  const netProfit = paidRevenue - cogs - totals.total;

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const amount = Number(fd.get("amount"));
    const category = String(fd.get("category")) as Expense["category"];
    const date = String(fd.get("date"));
    if (!(amount > 0)) return toast.error("Amount must be above 0");
    const entry: Expense = {
      id: editing && editing !== "new" ? editing.id : uid("exp"),
      category,
      amount: Math.round(amount),
      note: String(fd.get("note") ?? "").trim() || undefined,
      date,
      createdAt: editing && editing !== "new" ? editing.createdAt : new Date().toISOString(),
    };
    await db.put("expenses", entry);
    await db.logActivity(user?.email ?? "system", `Expense ${entry.category} ৳${entry.amount}`);
    toast.success("Expense saved");
    setEditing(null);
  };

  const months = useMemo(() => {
    const set = new Set(expenses.map((e) => e.date.slice(0, 7)));
    set.add(new Date().toISOString().slice(0, 7));
    return [...set].sort().reverse();
  }, [expenses]);

  return (
    <div>
      <AdminPageHeader
        title="Expenses"
        subtitle="Key purchases, ads, hosting — everything that eats your profit"
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Add expense</Button>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            {months.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} label="Revenue (paid)" value={tk(paidRevenue)} sub={month} tone="primary" />
        <StatCard icon={Wallet} label="Product costs" value={tk(cogs)} sub="keys you paid for" tone="warning" />
        <StatCard icon={Wallet} label="Expenses" value={tk(totals.total)} sub={month} tone="danger" />
        <StatCard icon={Wallet} label="Net profit" value={tk(netProfit)} sub={netProfit >= 0 ? "in the green ✓" : "loss — review costs"} tone={netProfit >= 0 ? "success" : "danger"} />
      </div>

      <Card className="mt-4 pt-0">
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Note</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">—</th>
              </tr>
            </thead>
            <tbody>
              {thisMonth.map((e) => (
                <tr key={e.id} className="border-b last:border-0">
                  <td className="px-4 py-2.5 text-xs">{formatDate(e.date)}</td>
                  <td className="px-4 py-2.5"><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold capitalize">{e.category}</span></td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{e.note ?? "—"}</td>
                  <td className="px-4 py-2.5 text-right font-extrabold">{tk(e.amount)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setEditing(e)}>Edit</Button>
                      <ConfirmButton
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onConfirm={async () => { await db.remove("expenses", e.id); toast.success("Expense deleted"); }}
                        title="Delete this expense?"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </ConfirmButton>
                    </div>
                  </td>
                </tr>
              ))}
              {thisMonth.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No expenses in {month}.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editing === "new" ? "Add expense" : "Edit expense"}</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Amount ৳</Label>
                <Input name="amount" type="number" min={1} defaultValue={editing && editing !== "new" ? editing.amount : ""} required />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <select name="category" defaultValue={editing && editing !== "new" ? editing.category : "keys"} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input name="date" type="date" defaultValue={editing && editing !== "new" ? editing.date : new Date().toISOString().slice(0, 10)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Note (optional)</Label>
              <Textarea name="note" rows={2} defaultValue={editing && editing !== "new" ? editing.note : ""} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">Save expense</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
