// Orders admin — filter/search, detail sheet with:
//   • payment verification (TrxID) → "Confirm payment"
//   • status workflow (confirm / deliver / cancel)
//   • per-item license key delivery → visible to customer instantly
//   • admin & delivery notes, printable invoice

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BadgeCheck,
  Ban,
  CalendarClock,
  CheckCircle2,
  Gift,
  KeyRound,
  PackageCheck,
  Search,
  Star,
  Truck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { InvoiceSheet, OrderItems, OrderPaymentBlock, OrderTimeline, StatusBadge } from "@/components/site/order-parts";
import { MethodLogo } from "@/lib/payment";
import { useAuth } from "@/context/auth";
import { db, useData, useSettings } from "@/data/store";
import { formatDateTime, timeAgo, tk } from "@/lib/format";
import { assignKeysFromPool, decrementStock, releaseKeys, restoreStock, availableKeys } from "@/lib/keys";
import { notifyDelivered } from "@/lib/notify";
import type { Order, OrderStatus } from "@/data/types";

const STATUSES: OrderStatus[] = ["pending", "confirmed", "delivered", "cancelled"];

export function OrdersAdmin() {
  const ordersAll = useData("orders");
  const users = useData("users");
  const settings = useSettings();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | OrderStatus>("all");
  const [selected, setSelected] = useState<Order | null>(null);

  const orders = useMemo(() => {
    const needle = q.toLowerCase().trim();
    return [...ordersAll]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((o) => {
        if (status !== "all" && o.status !== status) return false;
        if (!needle) return true;
        return [o.code, o.customer.name, o.customer.phone, o.customer.email, o.payment.trxId ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      });
  }, [ordersAll, q, status]);

  const selectedLive = selected ? ordersAll.find((o) => o.id === selected.id) ?? selected : null;

  const patchOrder = async (id: string, patch: Partial<Order>, logMsg: string) => {
    await db.patch("orders", id, { ...patch, updatedAt: new Date().toISOString() });
    await db.logActivity(user?.email ?? "system", logMsg);
    toast.success(logMsg);
  };

  const confirmPayment = async (o: Order) => {
    // F1 auto-delivery: pull license keys from the pool
    let updated = await assignKeysFromPool(o);
    // F16 stock decrement
    await decrementStock(updated);
    // F10 loyalty points grant
    const s = settings;
    if (s.loyalty.enabled && updated.userId) {
      const buyer = users.find((u) => u.id === updated.userId);
      if (buyer) {
        const earned = Math.floor(updated.total / 100) * s.loyalty.pointsPer100;
        if (earned > 0) {
          await db.patch("users", buyer.id, { points: (buyer.points ?? 0) + earned });
          await db.put("ledger", {
            id: `led_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
            userId: buyer.id,
            kind: "points_earn",
            amount: earned,
            note: `Order ${updated.code}`,
            orderId: updated.id,
            at: new Date().toISOString(),
          });
          toast.success(`+${earned} loyalty points → ${buyer.name}`);
        }
      }
    }
    // F9 referral commission on confirmation
    if (updated.referralCode) {
      const owner = users.find((u) => (u.referralCode ?? "").toUpperCase() === updated.referralCode);
      if (owner && s.referral.enabled) {
        const commission = Math.round((updated.total * s.referral.earnerPercent) / 100);
        await db.patch("users", owner.id, { balance: (owner.balance ?? 0) + commission });
        await db.put("ledger", {
          id: `led_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
          userId: owner.id,
          kind: "commission",
          amount: commission,
          note: `Referral commission — ${updated.code}`,
          orderId: updated.id,
          at: new Date().toISOString(),
        });
        toast.success(`Referral commission ৳${commission} → ${owner.name}`);
      }
    }
    await db.patch("orders", updated.id, {
      payment: { ...updated.payment, state: "paid", paidAt: new Date().toISOString() },
      status: "confirmed",
      updatedAt: new Date().toISOString(),
    });
    await db.logActivity(user?.email ?? "system", `Payment confirmed for ${updated.code}`);
    toast.success(`Payment confirmed for ${updated.code}${updated.items.some((i) => i.deliveryKey) ? " — keys auto-delivered from pool 🎉" : ""}`);
  };

  const markDelivered = async (o: Order) => {
    await db.patch("orders", o.id, { status: "delivered", updatedAt: new Date().toISOString() });
    await notifyDelivered(o);
    await db.logActivity(user?.email ?? "system", `Order ${o.code} marked delivered`);
    toast.success(`Order ${o.code} delivered — customer notified`);
  };

  const cancelOrder = async (o: Order) => {
    await releaseKeys(o);
    await restoreStock(o);
    await db.patch("orders", o.id, {
      status: "cancelled",
      payment: o.payment.state === "paid" ? o.payment : { ...o.payment, state: "failed" },
      updatedAt: new Date().toISOString(),
    });
    await db.logActivity(user?.email ?? "system", `Order ${o.code} cancelled`);
    toast.success(`Order ${o.code} cancelled — stock & keys restored`);
  };

  const saveKey = async (o: Order, itemIndex: number, value: string) => {
    const items = o.items.map((it, i) => (i === itemIndex ? { ...it, deliveryKey: value || undefined } : it));
    await db.patch("orders", o.id, { items, updatedAt: new Date().toISOString() });
    await db.logActivity(user?.email ?? "system", `Delivery key updated on ${o.code}`);
  };

  const saveExpiry = async (o: Order, itemIndex: number, value?: string) => {
    const items = o.items.map((it, i) => (i === itemIndex ? { ...it, expiresAt: value } : it));
    await db.patch("orders", o.id, { items, updatedAt: new Date().toISOString() });
  };

  const saveNote = async (o: Order, field: "adminNote" | "deliveryNote", value: string) => {
    await db.patch("orders", o.id, { [field]: value || undefined, updatedAt: new Date().toISOString() } as Partial<Order>);
  };

  const counts = STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = ordersAll.filter((o) => o.status === s).length;
    return acc;
  }, {});

  return (
    <div>
      <AdminPageHeader title="Orders" subtitle={`${ordersAll.length} total · ${counts.pending ?? 0} awaiting verification`} />

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Code, name, phone, TrxID…" className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <FilterChip active={status === "all"} onClick={() => setStatus("all")} label={`All (${ordersAll.length})`} />
          {STATUSES.map((s) => (
            <FilterChip key={s} active={status === s} onClick={() => setStatus(s)} label={`${s} (${counts[s] ?? 0})`} tone={s === "pending" ? "warning" : s === "delivered" ? "success" : s === "cancelled" ? "danger" : "default"} />
          ))}
        </div>
      </div>

      {/* Table */}
      <Card className="pt-0">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No orders match the filters.</td></tr>
                )}
                {orders.map((o) => (
                  <tr key={o.id} className="cursor-pointer border-b transition last:border-0 hover:bg-muted/50" onClick={() => setSelected(o)}>
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold">{o.code}</p>
                      <p className="text-xs text-muted-foreground">{timeAgo(o.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{o.customer.name}</p>
                      <p className="text-xs text-muted-foreground">{o.customer.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <MethodLogo method={o.payment.method} />
                      {o.payment.trxId && <p className="mt-1 font-mono text-[11px] text-muted-foreground">{o.payment.trxId}</p>}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold">{tk(o.total)}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {o.status === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 border-emerald-500/50 text-xs text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
                          onClick={(e) => { e.stopPropagation(); confirmPayment(o); }}
                        >
                          <BadgeCheck className="h-3.5 w-3.5" /> Verify
                        </Button>
                      )}
                      {o.status === "confirmed" && (
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); markDelivered(o); }}>
                          <PackageCheck className="h-3.5 w-3.5" /> Deliver
                        </Button>
                      )}
                      {(o.status === "delivered" || o.status === "cancelled") && (
                        <span className="text-xs text-muted-foreground">View details</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Detail sheet */}
      <Sheet open={!!selectedLive} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
          {selectedLive && (
            <>
              <SheetHeader>
                <SheetTitle className="flex flex-wrap items-center gap-2">
                  <span className="font-mono">{selectedLive.code}</span> <StatusBadge status={selectedLive.status} />
                </SheetTitle>
                <p className="text-xs text-muted-foreground">Placed {formatDateTime(selectedLive.createdAt)} · updated {timeAgo(selectedLive.updatedAt)}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {selectedLive.gift && <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary"><Gift className="h-3 w-3" /> Gift → {selectedLive.gift.recipientEmail}</span>}
                  {selectedLive.resellerDiscount ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">Reseller −{tk(selectedLive.resellerDiscount)}</span> : null}
                  {selectedLive.pointsRedeemed ? <span className="inline-flex items-center gap-1 rounded-full bg-star/15 px-2 py-0.5 text-[10px] font-bold text-star"><Star className="h-3 w-3" /> {selectedLive.pointsRedeemed} pts redeemed</span> : null}
                  {selectedLive.referralCode ? <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-600 dark:text-sky-400">Ref {selectedLive.referralCode}</span> : null}
                </div>
              </SheetHeader>

              <div className="mt-2 space-y-5 pb-6">
                <OrderTimeline status={selectedLive.status} />

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2">
                  {selectedLive.status === "pending" && (
                    <Button onClick={() => confirmPayment(selectedLive)} className="bg-emerald-600 hover:bg-emerald-700">
                      <BadgeCheck className="h-4 w-4" /> Confirm payment
                    </Button>
                  )}
                  {selectedLive.status === "confirmed" && (
                    <Button onClick={() => markDelivered(selectedLive)} className="bg-emerald-600 hover:bg-emerald-700">
                      <Truck className="h-4 w-4" /> Mark delivered
                    </Button>
                  )}
                  {selectedLive.status !== "cancelled" && selectedLive.status !== "delivered" && (
                    <ConfirmButton
                      variant="outline"
                      size="default"
                      confirmLabel="Cancel order"
                      title={`Cancel order ${selectedLive.code}?`}
                      description="The customer will see this order as cancelled. Use only for fraudulent or unpayable orders."
                      onConfirm={() => cancelOrder(selectedLive)}
                    >
                      <Ban className="h-4 w-4 text-destructive" /> Cancel
                    </ConfirmButton>
                  )}
                  <Button variant="outline" onClick={() => window.print()}><InvoiceStub /></Button>
                </div>

                {/* Customer */}
                <section>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Customer</h3>
                  <div className="rounded-xl border border-border p-4 text-sm">
                    <p className="font-bold">{selectedLive.customer.name} <span className="ml-1 text-xs font-normal text-muted-foreground">{selectedLive.userId ? "· registered" : "· guest"}</span></p>
                    <p className="text-muted-foreground">{selectedLive.customer.phone} · {selectedLive.customer.email}</p>
                    {selectedLive.customer.note && <p className="mt-1 rounded bg-muted px-2 py-1 text-xs">Note: {selectedLive.customer.note}</p>}
                  </div>
                </section>

                {/* Payment verification */}
                {(selectedLive.payment.method === "bkash" || selectedLive.payment.method === "nagad" || selectedLive.payment.method === "rocket") && (
                  <section>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Manual payment verification</h3>
                    <OrderPaymentBlock order={selectedLive} />
                    {selectedLive.payment.state === "awaiting_verification" && (
                      <div className="mt-2 flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Check your {selectedLive.payment.method} merchant app for TrxID <b>{selectedLive.payment.trxId}</b> from <b>{selectedLive.payment.senderPhone}</b>, then press "Confirm payment" above.
                      </div>
                    )}
                  </section>
                )}

                {/* Items + delivery */}
                <section>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Items & license delivery</h3>
                  <div className="space-y-3">
                    {selectedLive.items.map((it, i) => (
                      <div key={i} className="rounded-xl border border-border p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{it.name}</p>
                            <p className="text-xs text-muted-foreground">{it.plan} × {it.qty} · {tk(it.price)} each</p>
                          </div>
                          <span className="text-sm font-extrabold">{tk(it.price * it.qty)}</span>
                        </div>
                        <div className="mt-2">
                          <Label htmlFor={`exp-${i}`} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <CalendarClock className="h-3.5 w-3.5" /> Subscription expiry (for renewal reminders)
                          </Label>
                          <div className="mt-1 flex gap-2">
                            <Input
                              id={`exp-${i}`}
                              type="datetime-local"
                              defaultValue={it.expiresAt ? it.expiresAt.slice(0, 16) : ""}
                              className="text-xs"
                              onBlur={(e) => {
                                const v = e.target.value ? new Date(e.target.value).toISOString() : undefined;
                                if (v !== it.expiresAt) void saveExpiry(selectedLive, i, v);
                              }}
                            />
                            {!it.expiresAt && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 shrink-0 text-xs"
                                onClick={() => {
                                  const months = /12 month|1 year|year/i.test(it.plan) ? 12 : /6 month/i.test(it.plan) ? 6 : /3 month/i.test(it.plan) ? 3 : 1;
                                  const d = new Date();
                                  d.setMonth(d.getMonth() + months);
                                  void saveExpiry(selectedLive, i, d.toISOString());
                                  toast.success(`Expiry set to ${d.toLocaleDateString()} (${months} month${months > 1 ? "s" : ""} from plan)`);
                                }}
                              >
                                Auto from plan
                              </Button>
                            )}
                          </div>
                        </div>
                        <div className="mt-2">
                          <Label htmlFor={`key-${i}`} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <KeyRound className="h-3.5 w-3.5" /> License key / credentials (customer sees this)
                          </Label>
                          <Input
                            id={`key-${i}`}
                            defaultValue={it.deliveryKey ?? ""}
                            placeholder="e.g. W11PRO-XXXXX-XXXXX-XXXXX"
                            className="mt-1 font-mono text-xs"
                            onBlur={(e) => {
                              if (e.target.value !== (it.deliveryKey ?? "")) void saveKey(selectedLive, i, e.target.value);
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">Keys save automatically when you click away. Customer sees them under "delivered" instantly.</p>
                </section>

                {/* Totals */}
                <div className="rounded-xl border border-border p-4 text-sm">
                  <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span className="text-foreground">{tk(selectedLive.subtotal)}</span></div>
                  {selectedLive.discount > 0 && <div className="flex justify-between text-primary"><span>Discount {selectedLive.couponCode ? `(${selectedLive.couponCode})` : ""}</span><span>-{tk(selectedLive.discount)}</span></div>}
                  <Separator className="my-2" />
                  <div className="flex justify-between text-base font-extrabold"><span>Total</span><span>{tk(selectedLive.total)}</span></div>
                </div>

                {/* Notes */}
                <section className="space-y-3">
                  <div>
                    <Label htmlFor="delivery-note" className="text-xs">Delivery note (shown to customer)</Label>
                    <Textarea
                      id="delivery-note"
                      rows={2}
                      defaultValue={selectedLive.deliveryNote ?? ""}
                      placeholder="e.g. Key sent also via SMS to 017xxx"
                      className="mt-1 text-xs"
                      onBlur={(e) => {
                        if (e.target.value !== (selectedLive.deliveryNote ?? "")) void saveNote(selectedLive, "deliveryNote", e.target.value);
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="admin-note" className="text-xs">Internal admin note</Label>
                    <Textarea
                      id="admin-note"
                      rows={2}
                      defaultValue={selectedLive.adminNote ?? ""}
                      placeholder="Only staff can see this"
                      className="mt-1 text-xs"
                      onBlur={(e) => {
                        if (e.target.value !== (selectedLive.adminNote ?? "")) void saveNote(selectedLive, "adminNote", e.target.value);
                      }}
                    />
                  </div>
                </section>

                {/* Invoice (print) */}
                <div className="hidden print:block"><InvoiceSheet order={selectedLive} /></div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function FilterChip({ active, onClick, label, tone = "default" }: { active: boolean; onClick: () => void; label: string; tone?: "default" | "warning" | "success" | "danger" }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
        active
          ? tone === "warning"
            ? "bg-amber-500 text-white"
            : tone === "success"
              ? "bg-emerald-600 text-white"
              : tone === "danger"
                ? "bg-destructive text-white"
                : "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground hover:bg-accent"
      }`}
    >
      <span className="capitalize">{label}</span>
    </button>
  );
}

function InvoiceStub() {
  return <><X className="hidden" />Print invoice</>;
}
