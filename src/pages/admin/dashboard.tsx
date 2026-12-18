// Admin dashboard — live KPIs, revenue chart, status breakdown, top products,
// low-stock alerts, recent orders. Updates in real time (cross-tab included).

import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Download,
  Package,
  Receipt,
  Share2,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminPageHeader, StatCard } from "@/components/admin/bits";
import { StatusBadge } from "@/components/site/order-parts";
import { useData, useSettings } from "@/data/store";
import { formatDateTime, tk } from "@/lib/format";
import { timeAgo } from "@/lib/format";
import { useAuth } from "@/context/auth";

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  confirmed: "#0ea5e9",
  delivered: "#10b981",
  cancelled: "#ef4444",
};

function useDataReferralTotal(): number {
  const ledger = useData("ledger");
  return useMemo(() => ledger.filter((l) => l.kind === "commission").reduce((s, l) => s + l.amount, 0), [ledger]);
}

export function DashboardAdmin() {
  const orders = useData("orders");
  const downloads = useData("downloads");
  const products = useData("products");
  const users = useData("users");
  const reviews = useData("reviews");
  const messages = useData("messages");
  const expenses = useData("expenses");
  const settings = useSettings();
  const { user } = useAuth();

  const paid = useMemo(() => orders.filter((o) => o.status === "confirmed" || o.status === "delivered"), [orders]);
  const revenue = useMemo(() => paid.reduce((s, o) => s + o.total, 0), [paid]);
  const pending = useMemo(() => orders.filter((o) => o.status === "pending"), [orders]);
  const today = new Date().toISOString().slice(0, 10);
  const todayOrders = orders.filter((o) => o.createdAt.slice(0, 10) === today);

  // Revenue + orders per day, last 14 days
  const daily = useMemo(() => {
    const out: { day: string; label: string; revenue: number; orders: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayOrders = paid.filter((o) => o.createdAt.slice(0, 10) === key);
      out.push({
        day: key,
        label: d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
        revenue: dayOrders.reduce((s, o) => s + o.total, 0),
        orders: dayOrders.length,
      });
    }
    return out;
  }, [paid]);

  const byStatus = useMemo(() => {
    const counts = { pending: 0, confirmed: 0, delivered: 0, cancelled: 0 };
    for (const o of orders) counts[o.status]++;
    return (Object.entries(counts) as [string, number][]).map(([status, count]) => ({ status, count }));
  }, [orders]);

  const topProducts = useMemo(() => {
    const sold = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of paid) {
      for (const it of o.items) {
        const prev = sold.get(it.productId) ?? { name: it.name, qty: 0, revenue: 0 };
        prev.qty += it.qty;
        prev.revenue += it.qty * it.price;
        sold.set(it.productId, prev);
      }
    }
    return [...sold.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [paid]);

  const lowStock = useMemo(() => products.filter((p) => !p.inStock), [products]);

  // F4: profit = paid revenue − product costs − expenses (this month)
  const monthPrefix = new Date().toISOString().slice(0, 7);
  const profit = useMemo(() => {
    let cogs = 0;
    for (const o of paid) {
      if (!o.createdAt.startsWith(monthPrefix)) continue;
      for (const it of o.items) {
        const p = products.find((x) => x.id === it.productId);
        cogs += (p?.cost ?? 0) * it.qty;
      }
    }
    const exp = expenses.filter((e) => e.date.startsWith(monthPrefix)).reduce((s, e) => s + e.amount, 0);
    const rev = paid.filter((o) => o.createdAt.startsWith(monthPrefix)).reduce((s, o) => s + o.total, 0);
    return { rev, cogs, exp, net: rev - cogs - exp };
  }, [paid, products, expenses, monthPrefix]);

  // F3: upcoming renewals (next 7 days)
  const renewals = useMemo(() => {
    const out: { code: string; item: string; daysLeft: number }[] = [];
    for (const o of orders) {
      if (o.status !== "delivered") continue;
      for (const it of o.items) {
        if (!it.expiresAt) continue;
        const d = Math.ceil((new Date(it.expiresAt).getTime() - Date.now()) / 86_400_000);
        if (d <= 7) out.push({ code: o.code, item: it.name, daysLeft: d });
      }
    }
    return out.sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 5);
  }, [orders]);

  // F9: referral earnings this month
  const referralTotal = useDataReferralTotal();
  const customers = users.filter((u) => u.role === "customer" || u.role === "reseller");
  const recent = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <AdminPageHeader
        title={`${greeting}, ${user?.name.split(" ")[0]}`}
        subtitle={`Here's what's happening — ${pending.length} order${pending.length === 1 ? "" : "s"} awaiting verification right now.`}
        actions={
          <>
            <Button asChild variant="outline"><Link to="/admin/orders">Manage orders</Link></Button>
            <Button asChild><Link to="/admin/products"><Package className="h-4 w-4" /> Add product</Link></Button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} label="Revenue (paid)" value={tk(revenue)} sub={`${paid.length} paid orders`} tone="success" />
        <StatCard icon={Receipt} label="Total orders" value={orders.length} sub={`${todayOrders.length} today`} />
        <StatCard
          icon={AlertTriangle}
          label="Awaiting verification"
          value={pending.length}
          sub={pending.length > 0 ? "Action needed →" : "All caught up"}
          tone={pending.length > 0 ? "warning" : "success"}
        />
        <StatCard icon={Users} label="Customers" value={customers.length} sub={`${reviews.filter((r) => r.approved).length} approved reviews`} tone="primary" />
        <StatCard
          icon={TrendingUp}
          label="Net profit (month)"
          value={tk(profit.net)}
          sub={`rev ${tk(profit.rev)} − cost ${tk(profit.cogs)} − exp ${tk(profit.exp)}`}
          tone={profit.net >= 0 ? "success" : "danger"}
        />
        <StatCard
          icon={Download}
          label="Downloads"
          value={downloads.length}
          sub={`${downloads.filter((d) => Date.now() - Date.parse(d.at) < 30 * 864e5).length} in last 30 days · ${new Set(downloads.map((d) => d.userId)).size} users`}
          tone="primary"
        />
        <StatCard
          icon={Share2}
          label="Referral payouts"
          value={tk(referralTotal)}
          sub="commissions to referrers"
        />
      </div>

      {/* Charts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="pt-6 lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><TrendingUp className="h-4 w-4 text-primary" /> Revenue — last 14 days</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={daily} margin={{ top: 4, right: 8, bottom: 0, left: -12 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                  <ReTooltip
                    contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }}
                    formatter={(value: number | string, name: string) => (name === "revenue" ? tk(Number(value)) : value)}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="var(--color-primary)" strokeWidth={2.5} fill="url(#rev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardHeader>
            <CardTitle className="text-base">Orders by status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byStatus} margin={{ top: 4, right: 8, bottom: 0, left: -24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <ReTooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {byStatus.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 space-y-1.5">
              {byStatus.map((s) => (
                <div key={s.status} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 capitalize text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[s.status] }} />
                    {s.status}
                  </span>
                  <span className="font-bold tabular-nums">{s.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Renewals alert (F3) */}
      {settings.renewal.enabled && renewals.length > 0 && (
        <Card className="mt-4 border-amber-500/40 pt-6">
          <CardContent>
            <div className="mb-2 flex items-center justify-between">
              <p className="flex items-center gap-2 font-bold"><CalendarClock className="h-4 w-4 text-amber-500" /> Renewals due this week</p>
              <Button asChild variant="ghost" size="sm" className="h-7 text-xs"><Link to="/admin/renewals">Open Renewals <ArrowRight className="h-3 w-3" /></Link></Button>
            </div>
            <div className="space-y-1.5">
              {renewals.map((r) => (
                <div key={r.code + r.item} className="flex items-center justify-between text-sm">
                  <span className="min-w-0 truncate">{r.item} <span className="font-mono text-xs text-muted-foreground">{r.code}</span></span>
                  <span className={r.daysLeft <= 0 ? "font-bold text-destructive" : "font-bold text-amber-600 dark:text-amber-400"}>
                    {r.daysLeft <= 0 ? "expired" : `${r.daysLeft}d left`}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Row: top products + low stock + recent orders */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="pt-6">
          <CardHeader><CardTitle className="text-base">Top products (revenue)</CardTitle></CardHeader>
          <CardContent className="space-y-2.5">
            {topProducts.length === 0 && <p className="text-sm text-muted-foreground">No paid orders yet.</p>}
            {topProducts.map((p, i) => (
              <div key={p.name} className="flex items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent text-xs font-extrabold text-primary">#{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.qty} sold</p>
                </div>
                <span className="text-sm font-extrabold text-primary">{tk(p.revenue)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="h-4 w-4 text-amber-500" /> Out of stock</CardTitle></CardHeader>
          <CardContent className="space-y-2.5">
            {lowStock.length === 0 && <p className="text-sm text-muted-foreground">Everything is in stock</p>}
            {lowStock.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold">{p.name}</span>
                <Button asChild variant="ghost" size="sm" className="h-7 text-xs text-primary">
                  <Link to="/admin/products">Fix</Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="pt-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              Recent orders
              <Button asChild variant="ghost" size="sm" className="h-7 text-xs"><Link to="/admin/orders">All <ArrowRight className="h-3 w-3" /></Link></Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recent.map((o) => (
              <Link key={o.id} to="/admin/orders" className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold"><span className="font-mono">{o.code}</span> · {o.customer.name}</p>
                  <p className="text-xs text-muted-foreground">{timeAgo(o.createdAt)} · {o.payment.method}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-0.5">
                  <span className="text-sm font-extrabold">{tk(o.total)}</span>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Inbox + review nudges */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Card className="pt-6">
          <CardHeader><CardTitle className="text-base">Unread messages</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {messages.filter((m) => !m.read).length === 0 && <p className="text-sm text-muted-foreground">Inbox is clear</p>}
            {messages.filter((m) => !m.read).slice(0, 3).map((m) => (
              <Link key={m.id} to="/admin/messages" className="block rounded-lg px-2 py-1.5 hover:bg-muted">
                <p className="truncate text-sm font-bold">{m.subject}</p>
                <p className="truncate text-xs text-muted-foreground">{m.name} · {formatDateTime(m.createdAt)}</p>
              </Link>
            ))}
          </CardContent>
        </Card>
        <Card className="pt-6">
          <CardHeader><CardTitle className="text-base">Reviews awaiting moderation</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {reviews.filter((r) => !r.approved).length === 0 && <p className="text-sm text-muted-foreground">Nothing to moderate</p>}
            {reviews.filter((r) => !r.approved).slice(0, 3).map((r) => (
              <Link key={r.id} to="/admin/reviews" className="block rounded-lg px-2 py-1.5 hover:bg-muted">
                <p className="truncate text-sm font-bold">{r.userName} on {products.find((p) => p.id === r.productId)?.name ?? r.productId}</p>
                <p className="truncate text-xs text-muted-foreground">"{r.comment}"</p>
              </Link>
            ))}
            <Badge variant="secondary" className="mt-1">Tip: approving good reviews boosts sales</Badge>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
