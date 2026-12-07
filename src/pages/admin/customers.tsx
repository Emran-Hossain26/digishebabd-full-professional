// Customers admin — list, spend stats, block/unblock, ROLE MANAGEMENT
// (grant/revoke staff/admin/super_admin — super_admin only for roles).

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Ban, Search, ShieldCheck, Star, UserRound, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { AdminPageHeader, ConfirmButton } from "@/components/admin/bits";
import { ROLE_LABEL, useAuth } from "@/context/auth";
import { db, useData, useSettings } from "@/data/store";
import { uid } from "@/data/ids";
import { formatDate, tk } from "@/lib/format";
import type { Order, Role, User } from "@/data/types";

export function CustomersAdmin() {
  const users = useData("users");
  const orders = useData("orders");
  const ledger = useData("ledger");
  const settings = useSettings();
  const { user: me, isSuperAdmin } = useAuth();
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState<User | null>(null);

  const stats = useMemo(() => {
    const map = new Map<string, { orders: number; spent: number; last?: string }>();
    for (const o of orders) {
      if (!o.userId) continue;
      const prev = map.get(o.userId) ?? { orders: 0, spent: 0 };
      if (o.status !== "cancelled") {
        prev.orders += 1;
        prev.spent += o.total;
      }
      prev.last = !prev.last || o.createdAt > prev.last ? o.createdAt : prev.last;
      map.set(o.userId, prev);
    }
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const needle = q.toLowerCase().trim();
    return users
      .filter((u) => !needle || `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(needle))
      .sort((a, b) => (stats.get(b.id)?.spent ?? 0) - (stats.get(a.id)?.spent ?? 0));
  }, [users, q, stats]);

  const setRole = async (u: User, role: Role) => {
    if (u.id === me?.id && role !== "super_admin") {
      toast.error("You can't demote your own account");
      return;
    }
    try {
      await db.patch("users", u.id, { role });
    } catch (e) {
      await db.refresh();
      toast.error((e as Error).message || "The role could not be changed");
      return;
    }
    await db.logActivity(me?.email ?? "system", `Role of ${u.email} changed to ${role}`);
    toast.success(`${u.name} is now ${ROLE_LABEL[role]}`);
  };

  const toggleBlock = async (u: User) => {
    if (u.id === me?.id) {
      toast.error("You can't block your own account");
      return;
    }
    await db.patch("users", u.id, { blocked: !u.blocked });
    await db.logActivity(me?.email ?? "system", `${u.blocked ? "Unblocked" : "Blocked"} ${u.email}`);
    toast.success(u.blocked ? `${u.name} unblocked` : `${u.name} blocked`);
  };

  const walletAdjust = async (u: User, amount: number, note: string) => {
    if (!(amount > 0) && !(amount < 0)) return;
    await db.patch("users", u.id, { balance: Math.max(0, (u.balance ?? 0) + amount) });
    await db.put("ledger", {
      id: uid("led"),
      userId: u.id,
      kind: amount >= 0 ? "deposit" : "adjust",
      amount,
      note: note || (amount >= 0 ? "Manual top-up by admin" : "Manual deduction"),
      at: new Date().toISOString(),
    });
    await db.logActivity(me?.email ?? "system", `Wallet ${amount >= 0 ? "+" : "−"}৳${Math.abs(amount)} → ${u.email}`, note);
    toast.success(`Wallet updated: ৳${Math.abs(amount).toLocaleString("en-US")} ${amount >= 0 ? "added to" : "deducted from"} ${u.name}`);
  };

  const pointsAdjust = async (u: User, amount: number) => {
    if (!(amount > 0) && !(amount < 0)) return;
    await db.patch("users", u.id, { points: Math.max(0, (u.points ?? 0) + amount) });
    await db.put("ledger", {
      id: uid("led"),
      userId: u.id,
      kind: amount >= 0 ? "points_earn" : "points_redeem",
      amount,
      note: "Manual adjustment by admin",
      at: new Date().toISOString(),
    });
    toast.success(`Points updated for ${u.name}`);
  };

  const resetPassword = async (u: User) => {
    const temp = `Temp${Math.floor(1000 + Math.random() * 9000)}!`;
    const { hashPassword } = await import("@/lib/crypto");
    await db.patch("users", u.id, { passHash: await hashPassword(temp) });
    await db.logActivity(me?.email ?? "system", `Reset password for ${u.email}`);
    toast.success(`Temporary password for ${u.email}: ${temp}`, { duration: 15000 });
  };

  const detailOrders: Order[] = detail ? orders.filter((o) => o.userId === detail.id) : [];

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        subtitle={`${users.length} accounts · ${users.filter((u) => u.role !== "customer").length} staff/admin`}
      />

      <div className="relative mb-4 max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone…" className="pl-9" />
      </div>

      <Card className="pt-0">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-center">Orders</th>
                  <th className="px-4 py-3 text-right">Spent</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const st = stats.get(u.id);
                  return (
                    <tr key={u.id} className="border-b transition last:border-0 hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <button className="flex items-center gap-2.5 text-left" onClick={() => setDetail(u)}>
                          <span className={`grid h-9 w-9 place-items-center rounded-full text-xs font-bold ${u.blocked ? "bg-destructive/15 text-destructive" : "bg-primary/15 text-primary"}`}>
                            {u.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span>
                            <span className="flex items-center gap-1.5 font-bold">
                              {u.name}
                              {u.blocked && <Badge className="bg-destructive text-white hover:bg-destructive">Blocked</Badge>}
                              {u.id === me?.id && <Badge variant="secondary" className="text-[10px]">You</Badge>}
                            </span>
                            <span className="block text-xs text-muted-foreground">{u.email}</span>
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        {isSuperAdmin ? (
                          <Select value={u.role} onValueChange={(v) => setRole(u, v as Role)}>
                            <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="customer">Customer</SelectItem>
                              <SelectItem value="staff">Moderator</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="super_admin">Super Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant="secondary">{ROLE_LABEL[u.role]}</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center font-bold tabular-nums">{st?.orders ?? 0}</td>
                      <td className="px-4 py-3 text-right font-extrabold">{tk(st?.spent ?? 0)}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setDetail(u)}><UserRound className="h-3.5 w-3.5" /> Details</Button>
                          <ConfirmButton
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-destructive hover:text-destructive"
                            confirmLabel={u.blocked ? "Unblock" : "Block"}
                            title={u.blocked ? `Unblock ${u.name}?` : `Block ${u.name}?`}
                            description={u.blocked ? "They'll be able to sign in and order again." : "They'll be signed out and unable to sign in or order."}
                            onConfirm={() => toggleBlock(u)}
                          >
                            <Ban className="h-3.5 w-3.5" /> {u.blocked ? "Unblock" : "Block"}
                          </ConfirmButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="sm:max-w-lg">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" /> {detail.name}
                </DialogTitle>
                <p className="text-sm text-muted-foreground">{detail.email} · {detail.phone}</p>
              </DialogHeader>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-muted p-3">
                  <p className="text-xl font-extrabold">{detailOrders.filter((o) => o.status !== "cancelled").length}</p>
                  <p className="text-xs text-muted-foreground">orders</p>
                </div>
                <div className="rounded-xl bg-muted p-3">
                  <p className="text-xl font-extrabold text-primary">{tk(detailOrders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0))}</p>
                  <p className="text-xs text-muted-foreground">lifetime spend</p>
                </div>
                <div className="rounded-xl bg-muted p-3">
                  <p className="text-xl font-extrabold">{ROLE_LABEL[detail.role]}</p>
                  <p className="text-xs text-muted-foreground">role</p>
                </div>
              </div>
              <div className="max-h-52 space-y-1.5 overflow-y-auto">
                {detailOrders.length === 0 && <p className="text-sm text-muted-foreground">No orders yet.</p>}
                {detailOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
                    <span className="font-mono font-bold">{o.code}</span>
                    <span className="text-xs text-muted-foreground">{formatDate(o.createdAt)}</span>
                    <span className="font-extrabold">{tk(o.total)}</span>
                  </div>
                ))}
              </div>
              <Button variant="outline" onClick={() => resetPassword(detail)}>Reset password (generates temporary)</Button>

              {settings.reseller.enabled && (
                <Label className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm font-semibold">
                  <span>Reseller pricing ({settings.reseller.discountPercent}% off)</span>
                  <Switch
                    checked={detail.role === "reseller" || !!detail.isReseller}
                    onCheckedChange={async (v) => {
                      await db.patch("users", detail.id, { isReseller: v, role: v && detail.role === "customer" ? "reseller" : detail.role });
                      toast.success(v ? `${detail.name} is now a reseller` : "Reseller pricing removed");
                    }}
                    aria-label="Reseller"
                  />
                </Label>
              )}

              {settings.wallet.enabled && (
                <div className="rounded-xl border border-border p-3">
                  <p className="mb-2 flex items-center gap-2 text-sm font-bold"><Wallet className="h-4 w-4 text-primary" /> Wallet — ৳{(detail.balance ?? 0).toLocaleString("en-US")}</p>
                  <WalletAdjust onApply={(amt, note) => walletAdjust(detail, amt, note)} />
                  <div className="mt-2 max-h-28 space-y-1 overflow-y-auto">
                    {ledger.filter((l) => l.userId === detail.id).slice(0, 8).map((l) => (
                      <div key={l.id} className="flex justify-between text-xs text-muted-foreground">
                        <span className="truncate pr-2">{l.kind} {l.note ? `· ${l.note}` : ""}</span>
                        <span className={l.amount >= 0 ? "font-bold text-emerald-600 dark:text-emerald-400" : "font-bold text-destructive"}>{l.amount >= 0 ? "+" : "−"}৳{Math.abs(l.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {settings.loyalty.enabled && (
                <div className="rounded-xl border border-border p-3">
                  <p className="mb-2 flex items-center gap-2 text-sm font-bold"><Star className="h-4 w-4 text-star" /> Loyalty points — {detail.points ?? 0}</p>
                  <PointsAdjust onApply={(amt) => pointsAdjust(detail, amt)} />
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}


function WalletAdjust({ onApply }: { onApply: (amount: number, note: string) => void }) {
  const [amt, setAmt] = useState("");
  const [note, setNote] = useState("");
  const apply = (sign: 1 | -1) => {
    const v = Number(amt);
    if (!(v > 0)) return toast.error("Enter an amount above 0");
    onApply(sign * Math.round(v), note);
    setAmt("");
    setNote("");
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Input value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="৳ amount" type="number" className="h-8 w-28" />
      <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="note (e.g. bKash TrxID)" className="h-8 min-w-36 flex-1" />
      <Button size="sm" className="h-8" onClick={() => apply(1)}>+ Add</Button>
      <Button size="sm" variant="outline" className="h-8" onClick={() => apply(-1)}>− Deduct</Button>
    </div>
  );
}

function PointsAdjust({ onApply }: { onApply: (amount: number) => void }) {
  const [amt, setAmt] = useState("");
  const apply = (sign: 1 | -1) => {
    const v = Number(amt);
    if (!(v > 0)) return toast.error("Enter points above 0");
    onApply(sign * Math.round(v));
    setAmt("");
  };
  return (
    <div className="flex gap-2">
      <Input value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="points" type="number" className="h-8 w-28" />
      <Button size="sm" className="h-8" onClick={() => apply(1)}>+ Add</Button>
      <Button size="sm" variant="outline" className="h-8" onClick={() => apply(-1)}>− Deduct</Button>
    </div>
  );
}
