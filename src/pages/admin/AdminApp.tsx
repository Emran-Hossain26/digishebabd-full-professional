// Admin shell — role-guarded layout with sidebar, topbar, live alerts, and
// per-module permission gating (F20: Site Settings → Security → Permissions).

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation, NavLink } from "react-router-dom";
import { toast } from "sonner";
import {
  Bell,
  Boxes,
  ChevronLeft,
  ExternalLink,
  FileText,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Moon,
  Newspaper,
  Package,
  Receipt,
  Repeat,
  Settings as SettingsIcon,
  ShieldCheck,
  ShoppingBag,
  Star,
  Sun,
  Tags,
  Users,
  HelpCircle,
  LifeBuoy,
  BellRing,
  Wallet,
  Clock,
  Code2,
  LayoutTemplate,
  Inbox,
  ShieldAlert,
  MessagesSquare,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { useAuth, ROLE_LABEL } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { db, useData, useSettings } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

import { DashboardAdmin } from "@/pages/admin/dashboard";
import { OrdersAdmin } from "@/pages/admin/orders";
import { ProductsAdmin } from "@/pages/admin/products";
import { CategoriesAdmin } from "@/pages/admin/categories";
import { CouponsAdmin } from "@/pages/admin/coupons";
import { CustomersAdmin } from "@/pages/admin/customers";
import { ReviewsAdmin } from "@/pages/admin/reviews";
import { TestimonialsAdmin } from "@/pages/admin/testimonials";
import { FaqsAdmin } from "@/pages/admin/faqs";
import { BlogAdmin } from "@/pages/admin/blog";
import { MessagesAdmin } from "@/pages/admin/messages";
import { PagesAdmin } from "@/pages/admin/pages-admin";
import { SettingsAdmin } from "@/pages/admin/settings";
import { KeyPoolAdmin } from "@/pages/admin/keypool";
import { RenewalsAdmin } from "@/pages/admin/renewals";
import { SupportAdmin } from "@/pages/admin/support";
import { ChatAdmin } from "@/pages/admin/chat";
import { unreadForStaff } from "@/lib/chat";

const SB_MIN = 200;
const SB_MAX = 440;
const SB_DEFAULT = 240;
import { ExpensesAdmin } from "@/pages/admin/expenses";
import { AbandonedAdmin } from "@/pages/admin/abandoned";
import { OutboxAdmin } from "@/pages/admin/outbox";
import { SoftwareAdmin } from "@/pages/admin/software";
import { ServicesAdmin } from "@/pages/admin/services";
import { ShowcaseAdmin } from "@/pages/admin/showcase";
import { LeadsAdmin } from "@/pages/admin/leads";
import { ModerationAdmin } from "@/pages/admin/moderation";

export const ADMIN_MODULES = [
  "dashboard", "software", "services", "showcase", "leads", "moderation", "orders", "renewals", "abandoned", "customers", "coupons", "expenses",
  "products", "keypool", "categories", "reviews",
  "blog", "testimonials", "faqs", "pages", "messages", "chat", "support",
  "outbox", "settings",
] as const;

const NAV_GROUPS: { group: string; items: { to: string; id: string; label: string; icon: React.ElementType; minRole: number; badgeKey?: "pendingOrders" | "unreadMessages" | "pendingReviews" | "openTickets" | "newLeads" | "pendingModeration" | "unreadChats" }[] }[] = [
  {
    group: "Overview",
    items: [{ to: "/admin", id: "dashboard", label: "Dashboard", icon: LayoutDashboard, minRole: 1 }],
  },
  {
    group: "Software",
    items: [
      { to: "/admin/software", id: "software", label: "Software", icon: Code2, minRole: 2 },
      { to: "/admin/services", id: "services", label: "Services", icon: Wrench, minRole: 2 },
      { to: "/admin/showcase", id: "showcase", label: "Showcase (homepage)", icon: LayoutTemplate, minRole: 2 },
      { to: "/admin/leads", id: "leads", label: "Leads", icon: Inbox, minRole: 1, badgeKey: "newLeads" },
    ],
  },
  {
    group: "Sales",
    items: [
      { to: "/admin/orders", id: "orders", label: "Orders", icon: Receipt, minRole: 1, badgeKey: "pendingOrders" },
      { to: "/admin/renewals", id: "renewals", label: "Renewals", icon: Repeat, minRole: 1 },
      { to: "/admin/abandoned", id: "abandoned", label: "Abandoned Carts", icon: Clock, minRole: 2 },
      { to: "/admin/customers", id: "customers", label: "Customers", icon: Users, minRole: 2 },
      { to: "/admin/coupons", id: "coupons", label: "Coupons", icon: Tags, minRole: 2 },
      { to: "/admin/expenses", id: "expenses", label: "Expenses", icon: Wallet, minRole: 2 },
    ],
  },
  {
    group: "Catalog",
    items: [
      { to: "/admin/products", id: "products", label: "Products", icon: Package, minRole: 1 },
      { to: "/admin/keypool", id: "keypool", label: "Key Pool", icon: KeyRound, minRole: 1 },
      { to: "/admin/categories", id: "categories", label: "Categories", icon: Boxes, minRole: 2 },
      { to: "/admin/reviews", id: "reviews", label: "Reviews", icon: Star, minRole: 1, badgeKey: "pendingReviews" },
    ],
  },
  {
    group: "Content",
    items: [
      { to: "/admin/blog", id: "blog", label: "Blog", icon: Newspaper, minRole: 2 },
      { to: "/admin/testimonials", id: "testimonials", label: "Testimonials", icon: MessageSquareQuote, minRole: 2 },
      { to: "/admin/faqs", id: "faqs", label: "FAQs", icon: HelpCircle, minRole: 2 },
      { to: "/admin/pages", id: "pages", label: "Pages", icon: FileText, minRole: 2 },
      { to: "/admin/moderation", id: "moderation", label: "Moderation", icon: ShieldAlert, minRole: 1, badgeKey: "pendingModeration" },
      { to: "/admin/chat", id: "chat", label: "Chat", icon: MessagesSquare, minRole: 1, badgeKey: "unreadChats" },
      { to: "/admin/messages", id: "messages", label: "Contact Messages", icon: Mail, minRole: 1, badgeKey: "unreadMessages" },
      { to: "/admin/support", id: "support", label: "Support Tickets", icon: LifeBuoy, minRole: 1, badgeKey: "openTickets" },
    ],
  },
  {
    group: "System",
    items: [
      { to: "/admin/outbox", id: "outbox", label: "Notifications", icon: BellRing, minRole: 2 },
      { to: "/admin/settings", id: "settings", label: "Site Settings", icon: SettingsIcon, minRole: 2 },
    ],
  },
];

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1320, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
    setTimeout(() => void ctx.close(), 800);
  } catch {
    /* audio blocked — ignore */
  }
}

/** Can this user see a module? (F20 permission matrix + role rank) */
export function canAccess(role: string, moduleId: string, rolePermissions: { staff: string[]; admin: string[] }): boolean {
  if (role === "super_admin") return true;
  if (role === "admin") {
    const list = rolePermissions.admin;
    return list.length === 0 || list.includes(moduleId);
  }
  if (role === "staff") {
    const list = rolePermissions.staff;
    return list.length === 0 || list.includes(moduleId);
  }
  return false;
}

function AdminLayout() {
  const { user, isStaffOrAbove, logout } = useAuth();
  const { mode, toggle } = useTheme();
  const settings = useSettings();
  const location = useLocation();
  const orders = useData("orders");
  const messages = useData("messages");
  const reviews = useData("reviews");
  const tickets = useData("tickets");
  const leads = useData("leads");
  const pendingComments = useData("comments").filter((c) => !c.approved).length;
  const chats = useData("chats");
  const [mobileNav, setMobileNav] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("dsb:admin-collapsed") === "1");
  // Sidebar width: drag the right edge (double-click resets). Remembered in this browser.
  const [sbWidth, setSbWidth] = useState(() => {
    const n = Number(localStorage.getItem("dsb:admin-sidebar-w"));
    return Number.isFinite(n) && n >= SB_MIN && n <= SB_MAX ? n : SB_DEFAULT;
  });
  const [resizing, setResizing] = useState(false);

  const [bellOpen, setBellOpen] = useState(false);
  usePageMeta("Admin", undefined, undefined, { noindex: true });

  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const unreadMessages = messages.filter((m) => !m.read).length;
  const pendingReviews = reviews.filter((r) => !r.approved).length;
  const openTickets = tickets.filter((x) => x.status !== "closed").length;
  const newLeads = leads.filter((l) => l.status === "new").length;
  const pendingModeration = pendingReviews + pendingComments;
  const unreadChats = unreadForStaff(chats);
  const badges = useMemo(
    () => ({ pendingOrders, unreadMessages, pendingReviews, openTickets, newLeads, pendingModeration, unreadChats }),
    [pendingOrders, unreadMessages, pendingReviews, openTickets, newLeads, pendingModeration, unreadChats],
  );

  // LIVE ALERTS — cross-tab: fires when a brand-new pending order appears.
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const pending = orders.filter((o) => o.status === "pending" && o.payment.state === "awaiting_verification");
    if (seen.current === null) {
      seen.current = new Set(pending.map((o) => o.id));
      return;
    }
    for (const o of pending) {
      if (!seen.current.has(o.id)) {
        seen.current.add(o.id);
        beep();
        toast(`New order ${o.code} — ${o.customer.name} paid via ${o.payment.method}`, {
          description: `${o.items.length} item(s) · verify payment in Orders`,
          duration: 10000,
        });
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try {
            new Notification("New order", { body: `${o.code} · ${o.customer.name} · pending verification` });
          } catch {
            /* ignore */
          }
        }
      }
    }
  }, [orders]);

  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission();
    }
  }, []);

  if (!user) {
    return <Navigate to={`/auth?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (!isStaffOrAbove) {
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="max-w-md rounded-2xl border border-border bg-card p-8 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="mt-4 text-xl font-extrabold">Access restricted</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This area is for staff and admins. Your role: {ROLE_LABEL[user.role]}.
          </p>
          <Button asChild className="mt-5"><Link to="/">Back to store</Link></Button>
        </div>
      </div>
    );
  }

  const roleRank = user.role === "staff" ? 1 : user.role === "admin" ? 2 : 3;
  const allowed = (id: string) => canAccess(user.role, id, settings.rolePermissions);

  // Notification bell: one row per kind of work waiting, with a preview of the newest item.
  const latest = <T extends { createdAt?: string }>(list: T[]) => [...list].sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")))[0];
  const bellRows = [
    { key: "orders", id: "orders", minRole: 1, to: "/admin/orders", icon: Receipt, label: "Orders awaiting verification", count: pendingOrders,
      preview: (() => { const o = latest(orders.filter((x) => x.status === "pending")); return o ? `${o.code} · ${o.customer.name}` : ""; })() },
    { key: "chat", id: "chat", minRole: 1, to: "/admin/chat", icon: MessagesSquare, label: "Unread chats", count: unreadChats,
      preview: (() => { const c = chats.filter((x) => x.status === "open" && !x.staffRead).sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))[0]; return c ? `${c.userName} · ${c.subject}` : ""; })() },
    { key: "messages", id: "messages", minRole: 1, to: "/admin/messages", icon: Mail, label: "New contact messages", count: unreadMessages,
      preview: (() => { const m = latest(messages.filter((x) => !x.read)); return m ? `${m.name} · ${m.subject}` : ""; })() },
    { key: "tickets", id: "support", minRole: 1, to: "/admin/support", icon: LifeBuoy, label: "Open support tickets", count: openTickets,
      preview: (() => { const t = latest(tickets.filter((x) => x.status !== "closed")); return t ? `${t.code} · ${t.subject}` : ""; })() },
    { key: "leads", id: "leads", minRole: 1, to: "/admin/leads", icon: Inbox, label: "New leads", count: newLeads,
      preview: (() => { const l = latest(leads.filter((x) => x.status === "new")); return l ? `${l.name}${l.softwareName ? ` · ${l.softwareName}` : ""}` : ""; })() },
  ].filter((r) => r.count > 0 && roleRank >= r.minRole && allowed(r.id));
  const bellTotal = bellRows.reduce((n, r) => n + r.count, 0);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("dsb:admin-collapsed", next ? "1" : "0");
  };

  const startResize = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const left = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect().left;
    let last = sbWidth;
    setResizing(true);
    const move = (ev: PointerEvent) => {
      last = Math.min(SB_MAX, Math.max(SB_MIN, Math.round(ev.clientX - left)));
      setSbWidth(last);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setResizing(false);
      localStorage.setItem("dsb:admin-sidebar-w", String(last));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const resetWidth = () => {
    setSbWidth(SB_DEFAULT);
    localStorage.setItem("dsb:admin-sidebar-w", String(SB_DEFAULT));
  };

  const NavList = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((g) => {
        const items = g.items.filter((i) => roleRank >= i.minRole && allowed(i.id));
        if (items.length === 0) return null;
        return (
          <div key={g.group}>
            {!collapsed && <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">{g.group}</p>}
            <div className="space-y-0.5">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/admin"}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-accent hover:text-accent-foreground",
                      isActive && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                      collapsed && "justify-center px-2",
                    )
                  }
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                  {!collapsed && item.badgeKey && badges[item.badgeKey] > 0 && (
                    <Badge className="ml-auto h-5 min-w-5 justify-center rounded-full bg-sale px-1.5 text-[10px] text-white hover:bg-sale">
                      {badges[item.badgeKey]}
                    </Badge>
                  )}
                  {collapsed && item.badgeKey && badges[item.badgeKey] > 0 && (
                    <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-sale" />
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside
        style={{ width: collapsed ? 64 : sbWidth }}
        className={cn("sticky top-0 flex h-screen shrink-0 flex-col border-r border-border bg-card", !resizing && "transition-[width]")}
      >
        {!collapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Drag to resize the sidebar (double-click to reset)"
            title="Drag to resize · double-click to reset"
            onPointerDown={startResize}
            onDoubleClick={resetWidth}
            className="absolute right-0 top-0 z-40 h-full w-2 cursor-col-resize touch-none"
          >
            <span className={cn("absolute right-0 top-0 h-full w-0.5 transition-colors", resizing ? "bg-primary" : "bg-transparent hover:bg-primary/60")} />
          </div>
        )}
        <div className={cn("flex h-14 items-center gap-2 border-b border-border px-4", collapsed && "justify-center px-2")}>
          <Link to="/admin" className="flex items-center gap-2 font-extrabold">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><ShoppingBag className="h-4 w-4" /></span>
            {!collapsed && <span>Admin</span>}
          </Link>
          {!collapsed && (
            <button onClick={toggleCollapse} className="ml-auto rounded-md p-1.5 text-muted-foreground hover:bg-muted" aria-label="Collapse sidebar">
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>
        <NavList />
        <div className="border-t border-border p-3">
          {collapsed && (
            <Button variant="ghost" size="sm" onClick={toggleCollapse} aria-label="Expand sidebar" title="Expand sidebar" className="w-full justify-center">
              <ChevronLeft className="h-4 w-4 rotate-180" />
            </Button>
          )}
          <Button variant="ghost" size="sm" asChild className={cn("w-full justify-start gap-2", collapsed && "justify-center")}>
            <Link to="/"><Home className="h-4 w-4" />{!collapsed && "View store"}</Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={logout} className={cn("w-full justify-start gap-2 text-destructive hover:text-destructive", collapsed && "justify-center")}>
            <LogOut className="h-4 w-4" />{!collapsed && "Sign out"}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/85 px-4 backdrop-blur">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open admin menu">
            <Menu className="h-5 w-5" />
          </Button>
          {collapsed && (
            <button onClick={toggleCollapse} className="hidden rounded-md p-1.5 text-muted-foreground hover:bg-muted lg:block" aria-label="Expand sidebar">
              <ChevronLeft className="h-4 w-4 rotate-180" />
            </button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme" className="rounded-full">
              {mode === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <Popover open={bellOpen} onOpenChange={setBellOpen}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative rounded-full" aria-label="Notifications">
                  <Bell className="h-5 w-5" />
                  {bellTotal > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-sale px-1 text-[10px] font-bold text-white">
                      {bellTotal > 99 ? "99+" : bellTotal}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <p className="text-sm font-bold">Notifications</p>
                  <span className="text-xs text-muted-foreground">{bellTotal} need attention</span>
                </div>
                {bellRows.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-muted-foreground">You are all caught up.</p>
                ) : (
                  <ul className="max-h-[22rem] divide-y divide-border overflow-y-auto">
                    {bellRows.map((r) => (
                      <li key={r.key}>
                        <Link to={r.to} onClick={() => setBellOpen(false)} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/60">
                          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><r.icon className="h-4 w-4" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold">{r.label}</span>
                              <span className="rounded-full bg-sale px-2 py-0.5 text-[10px] font-bold text-white">{r.count}</span>
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">{r.preview}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </PopoverContent>
            </Popover>
            <div className="flex items-center gap-2 rounded-full border border-border py-1 pl-1 pr-3">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden text-xs sm:block">
                <span className="block font-bold leading-tight">{user.name}</span>
                <span className="block text-muted-foreground">{ROLE_LABEL[user.role]}</span>
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>

        <footer className="border-t border-border px-6 py-3 text-center text-xs text-muted-foreground">
          Admin · data mode: <Badge variant="secondary" className="text-[10px]">{db.mode}</Badge> · <Link to="/" className="underline">storefront <ExternalLink className="inline h-3 w-3" /></Link>
        </footer>
      </div>

      <Sheet open={mobileNav} onOpenChange={setMobileNav}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="flex h-14 items-center gap-2 border-b px-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground"><ShoppingBag className="h-4 w-4" /></span>
            Admin Panel
          </SheetTitle>
          <NavList onNavigate={() => setMobileNav(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** Route-level permission guard (F20). */
function Guard({ id, children }: { id: string; children: React.ReactNode }) {
  const { user } = useAuth();
  const settings = useSettings();
  if (!user) return <Navigate to="/auth?redirect=/admin" replace />;
  if (!canAccess(user.role, id, settings.rolePermissions)) {
    return (
      <div className="grid place-items-center py-20 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-destructive" />
        <h1 className="mt-4 text-xl font-extrabold">Module not permitted</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your role ({ROLE_LABEL[user.role]}) doesn't include the "{id}" module. Ask a super admin to grant it in Site Settings → Security.</p>
      </div>
    );
  }
  return <>{children}</>;
}

export function AdminApp() {
  const g = (id: string, node: React.ReactNode) => <Guard id={id}>{node}</Guard>;
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={g("dashboard", <DashboardAdmin />)} />
        <Route path="software" element={g("software", <SoftwareAdmin />)} />
        <Route path="services" element={g("services", <ServicesAdmin />)} />
        <Route path="showcase" element={g("showcase", <ShowcaseAdmin />)} />
        <Route path="leads" element={g("leads", <LeadsAdmin />)} />
        <Route path="moderation" element={g("moderation", <ModerationAdmin />)} />
        <Route path="orders" element={g("orders", <OrdersAdmin />)} />
        <Route path="renewals" element={g("renewals", <RenewalsAdmin />)} />
        <Route path="abandoned" element={g("abandoned", <AbandonedAdmin />)} />
        <Route path="products" element={g("products", <ProductsAdmin />)} />
        <Route path="keypool" element={g("keypool", <KeyPoolAdmin />)} />
        <Route path="categories" element={g("categories", <CategoriesAdmin />)} />
        <Route path="coupons" element={g("coupons", <CouponsAdmin />)} />
        <Route path="customers" element={g("customers", <CustomersAdmin />)} />
        <Route path="reviews" element={g("reviews", <ReviewsAdmin />)} />
        <Route path="testimonials" element={g("testimonials", <TestimonialsAdmin />)} />
        <Route path="faqs" element={g("faqs", <FaqsAdmin />)} />
        <Route path="blog" element={g("blog", <BlogAdmin />)} />
        <Route path="messages" element={g("messages", <MessagesAdmin />)} />
        <Route path="chat" element={g("chat", <ChatAdmin />)} />
        <Route path="support" element={g("support", <SupportAdmin />)} />
        <Route path="expenses" element={g("expenses", <ExpensesAdmin />)} />
        <Route path="outbox" element={g("outbox", <OutboxAdmin />)} />
        <Route path="pages" element={g("pages", <PagesAdmin />)} />
        <Route path="settings" element={g("settings", <SettingsAdmin />)} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
