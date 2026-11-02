// Renewals admin (F3) — subscriptions expiring soon, one-click reminders.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BellRing, CalendarClock, Repeat } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AdminPageHeader } from "@/components/admin/bits";
import { db, useData, useSettings } from "@/data/store";
import { useAuth } from "@/context/auth";
import { notifyRenewal } from "@/lib/notify";
import { formatDate, tk } from "@/lib/format";
import { cn } from "@/lib/utils";

type Row = { orderCode: string; orderId: string; customer: string; phone: string; item: string; plan: string; expiresAt: string; daysLeft: number };

export function RenewalsAdmin() {
  const orders = useData("orders");
  const settings = useSettings();
  const { user } = useAuth();
  const [sent, setSent] = useState<Set<string>>(new Set());

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (const o of orders) {
      if (o.status !== "delivered") continue;
      for (const it of o.items) {
        if (!it.expiresAt) continue;
        const daysLeft = Math.ceil((new Date(it.expiresAt).getTime() - Date.now()) / 86_400_000);
        if (daysLeft > 30) continue;
        out.push({
          orderCode: o.code,
          orderId: o.id,
          customer: o.customer.name,
          phone: o.customer.phone,
          item: it.name,
          plan: it.plan,
          expiresAt: it.expiresAt,
          daysLeft,
        });
      }
    }
    return out.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [orders]);

  const remind = async (r: Row) => {
    await notifyRenewal(r.phone, r.customer, r.item, r.orderCode, r.daysLeft);
    await db.logActivity(user?.email ?? "system", `Renewal reminder sent to ${r.customer}`, `${r.item} · ${r.orderCode}`);
    setSent((s) => new Set([...s, `${r.orderId}:${r.item}`]));
    toast.success(`Reminder queued for ${r.customer} (see Notifications)`);
  };

  const markExpired = async (r: Row) => {
    // clear expiry → item stops appearing; admin can re-set after renewal
    const order = orders.find((o) => o.id === r.orderId);
    if (!order) return;
    const items = order.items.map((it) => (it.name === r.item && it.expiresAt === r.expiresAt ? { ...it, expiresAt: undefined } : it));
    await db.patch("orders", order.id, { items });
    toast.success("Marked renewed — set a new expiry after the customer pays");
  };

  return (
    <div>
      <AdminPageHeader
        title="Renewals"
        subtitle={
          settings.renewal.enabled
            ? `Subscriptions expiring within 30 days · reminders go out ${settings.renewal.daysBefore} day(s) before expiry (configurable in Settings → Marketing)`
            : "Renewal reminders are disabled in Settings → Marketing"
        }
      />

      {/* urgency groups */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Expired / today", min: -999, max: 0, tone: "bg-destructive text-white" },
          { label: "Within 7 days", min: 1, max: 7, tone: "bg-amber-500 text-white" },
          { label: "8–30 days", min: 8, max: 30, tone: "bg-sky-500 text-white" },
        ].map((g) => {
          const n = rows.filter((r) => r.daysLeft >= g.min && r.daysLeft <= g.max).length;
          return (
            <Card key={g.label} className="pt-5">
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{g.label}</p>
                  <p className="text-2xl font-extrabold">{n}</p>
                </div>
                <span className={cn("grid h-10 w-10 place-items-center rounded-xl", g.tone)}><CalendarClock className="h-5 w-5" /></span>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="space-y-2.5">
        {rows.length === 0 && (
          <Card className="pt-6">
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <Repeat className="h-8 w-8 text-muted-foreground" />
              <p className="font-bold">No expiring subscriptions</p>
              <p className="text-sm text-muted-foreground">When you deliver subscription items, press "Set expiry" in the order to track renewals.</p>
            </CardContent>
          </Card>
        )}
        {rows.map((r) => {
          const key = `${r.orderId}:${r.item}`;
          return (
            <Card key={key} className="pt-4">
              <CardContent className="flex flex-wrap items-center gap-3">
                <span className={cn(
                  "grid h-11 w-11 shrink-0 place-items-center rounded-xl text-sm font-extrabold",
                  r.daysLeft <= 0 ? "bg-destructive/10 text-destructive" : r.daysLeft <= 7 ? "bg-amber-500/10 text-amber-600 dark:text-amber-400" : "bg-sky-500/10 text-sky-600 dark:text-sky-400",
                )}>
                  {r.daysLeft <= 0 ? "!" : `${r.daysLeft}d`}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{r.item} <span className="text-xs font-normal text-muted-foreground">({r.plan})</span></p>
                  <p className="text-xs text-muted-foreground">{r.customer} · {r.phone} · order <span className="font-mono">{r.orderCode}</span></p>
                </div>
                <Badge variant={r.daysLeft <= 0 ? "destructive" : "secondary"}>expires {formatDate(r.expiresAt)}</Badge>
                <Button size="sm" variant="outline" disabled={sent.has(key)} onClick={() => remind(r)}>
                  <BellRing className="h-3.5 w-3.5" /> {sent.has(key) ? "Reminded" : "Send reminder"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => markExpired(r)}>Mark renewed</Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
