// Customer account — overview, orders (keys + reorder), wishlist, profile,
// wallet (F7), support tickets (F6), refer & earn (F9), loyalty points (F10).

import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Copy,
  Gift,
  Heart,
  KeyRound,
  LifeBuoy,
  Package,
  Repeat,
  Share2,
  ShoppingBag,
  Star,
  UserRound,
  Wallet,
  MessagesSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/site/bits";
import { ProductCard } from "@/components/site/product-card";
import { InvoiceSheet, OrderItems, OrderTimeline, StatusBadge } from "@/components/site/order-parts";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/context/auth";
import { useCart } from "@/context/cart";
import { useT } from "@/context/lang";
import { db, useData, useSettings } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { formatDateTime, tk } from "@/lib/format";
import { ROLE_LABEL } from "@/context/auth";
import { uid } from "@/data/ids";
import { CustomerChat } from "@/components/chat/customer-chat";
import { unreadForUser } from "@/lib/chat";
import type { LedgerEntry, Order, Ticket } from "@/data/types";

export function AccountPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "overview";
  const setTab = (v: string) => setParams({ tab: v }, { replace: true });

  const { t } = useT();
  const { user, isAdmin, updateProfile, changePassword, logout } = useAuth();
  const { wishlist, add } = useCart();
  const products = useData("products");
  const ordersAll = useData("orders");
  const ledger = useData("ledger");
  const tickets = useData("tickets");
  const chats = useData("chats");
  const settings = useSettings();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<Order | null>(null);

  usePageMeta(t("My Account"), undefined, undefined, { noindex: true });

  const orders = useMemo(
    () => ordersAll.filter((o) => o.userId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [ordersAll, user?.id],
  );
  const myLedger = useMemo(
    () => ledger.filter((l) => l.userId === user?.id).sort((a, b) => b.at.localeCompare(a.at)),
    [ledger, user?.id],
  );
  const myTickets = useMemo(
    () => tickets.filter((x) => x.userId === user?.id || x.email === user?.email).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [tickets, user?.id, user?.email],
  );

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={<UserRound className="h-6 w-6" />}
          title={t("Please sign in first")}
          text={t("Track orders, store license keys, manage your wishlist.")}
          actionLabel={t("Sign in")}
          actionTo="/auth?redirect=/account"
        />
      </div>
    );
  }

  const me = user; // live object via useData in AuthProvider
  const spent = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  const keys = orders.flatMap((o) => o.items.filter((it) => it.deliveryKey).map((it) => ({ order: o.code, name: it.name, key: it.deliveryKey! })));
  const wishProducts = products.filter((p) => wishlist.includes(p.id));

  const reorder = (o: Order) => {
    for (const it of o.items) {
      const p = products.find((x) => x.id === it.productId);
      if (p) add(p, it.plan, it.qty);
    }
    toast.success("Items added back to your cart");
    setCartOpenSoon();
  };
  function setCartOpenSoon() {
    navigate("/cart");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{t("My Account")}</h1>
          <p className="text-sm text-muted-foreground">{user.name} · {ROLE_LABEL[user.role]}</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && <Button variant="outline" asChild><Link to="/admin">Admin Panel</Link></Button>}
          <Button variant="outline" onClick={() => { logout(); navigate("/"); }}>{t("Sign out")}</Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">{t("Overview")}</TabsTrigger>
          <TabsTrigger value="orders"><Package className="mr-1.5 h-4 w-4" /> {t("Orders")} ({orders.length})</TabsTrigger>
          {settings.wallet.enabled && <TabsTrigger value="wallet"><Wallet className="mr-1.5 h-4 w-4" /> {t("Wallet")}</TabsTrigger>}
          <TabsTrigger value="chat"><MessagesSquare className="mr-1.5 h-4 w-4" /> {t("Chat")}{user && unreadForUser(chats, user.id) > 0 ? ` (${unreadForUser(chats, user.id)})` : ""}</TabsTrigger>
          <TabsTrigger value="support"><LifeBuoy className="mr-1.5 h-4 w-4" /> {t("Support")} ({myTickets.filter((x) => x.status !== "closed").length})</TabsTrigger>
          {settings.referral.enabled && <TabsTrigger value="refer"><Share2 className="mr-1.5 h-4 w-4" /> {t("Refer & Earn")}</TabsTrigger>}
          <TabsTrigger value="wishlist"><Heart className="mr-1.5 h-4 w-4" /> {t("Wishlist")} ({wishProducts.length})</TabsTrigger>
          <TabsTrigger value="profile"><UserRound className="mr-1.5 h-4 w-4" /> {t("Profile")}</TabsTrigger>
        </TabsList>

        {/* ── Overview ── */}
        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="pt-6"><CardContent>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Total orders")}</p>
              <p className="text-3xl font-extrabold">{orders.length}</p>
            </CardContent></Card>
            <Card className="pt-6"><CardContent>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Total spent")}</p>
              <p className="text-3xl font-extrabold text-primary">{tk(spent)}</p>
            </CardContent></Card>
            {settings.wallet.enabled && (
              <Card className="pt-6"><CardContent>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Wallet")}</p>
                <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{tk(me.balance ?? 0)}</p>
              </CardContent></Card>
            )}
            {settings.loyalty.enabled && (
              <Card className="pt-6"><CardContent>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Points")}</p>
                <p className="flex items-center gap-1.5 text-3xl font-extrabold text-star"><Star className="h-6 w-6 fill-star" /> {me.points ?? 0}</p>
              </CardContent></Card>
            )}
          </div>

          {keys.length > 0 && (
            <Card className="pt-6">
              <CardContent>
                <p className="mb-3 flex items-center gap-2 font-bold"><KeyRound className="h-4 w-4 text-primary" /> {t("License keys")}</p>
                <div className="space-y-2">
                  {keys.map((k, i) => (
                    <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                      <span className="min-w-0 truncate font-semibold">{k.name}</span>
                      <code className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-bold">{k.key}</code>
                      <span className="text-xs text-muted-foreground">{k.order}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {orders.length > 0 && (
            <Card className="pt-6">
              <CardContent>
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-bold">{t("Recent orders")}</p>
                  <Button variant="ghost" size="sm" onClick={() => setTab("orders")}>{t("View all")}</Button>
                </div>
                <div className="space-y-2">
                  {orders.slice(0, 3).map((o) => (
                    <div key={o.id} className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                      <button className="font-mono font-bold hover:text-primary" onClick={() => setDetail(o)}>{o.code}</button>
                      <span className="text-muted-foreground">{formatDateTime(o.createdAt)}</span>
                      <StatusBadge status={o.status} />
                      <span className="font-extrabold">{tk(o.total)}</span>
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => reorder(o)}><Repeat className="h-3 w-3" /> {t("Reorder")}</Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ── Orders ── */}
        <TabsContent value="orders" className="mt-4">
          {orders.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="h-6 w-6" />}
              title={t("No orders yet")}
              text={t("Browse the shop and add some genuine digital goodies.")}
              actionLabel={t("Shop")}
              actionTo="/shop"
            />
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <Card key={o.id} className="pt-0">
                  <CardContent className="flex flex-wrap items-center gap-3 p-4">
                    <button onClick={() => setDetail(o)} className="font-mono text-sm font-bold hover:text-primary">{o.code}</button>
                    <span className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</span>
                    {o.gift && <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary"><Gift className="h-3 w-3" /> Gift</span>}
                    <StatusBadge status={o.status} />
                    <span className="ml-auto font-extrabold">{tk(o.total)}</span>
                    <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setDetail(o)}>{t("Review")}</Button>
                    <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => reorder(o)}><Repeat className="h-3 w-3" /> {t("Reorder")}</Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── Wallet (F7) ── */}
        {settings.wallet.enabled && (
          <TabsContent value="wallet" className="mt-4">
            <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
              <Card className="pt-6">
                <CardContent className="text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Balance")}</p>
                  <p className="mt-1 text-4xl font-extrabold text-emerald-600 dark:text-emerald-400">{tk(me.balance ?? 0)}</p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Send money to {settings.payments.bkash.number} on WhatsApp — the admin adds it to your wallet after verification.
                  </p>
                  <Button asChild size="sm" variant="outline" className="mt-3">
                    <a href={`https://wa.me/${settings.payments.whatsapp.number}?text=${encodeURIComponent(`Hello! I want to add ৳... to my wallet. My email: ${me.email}`)}`} target="_blank" rel="noreferrer">
                      Request top-up on WhatsApp
                    </a>
                  </Button>
                </CardContent>
              </Card>
              <Card className="pt-6">
                <CardContent>
                  <p className="mb-3 font-bold">{t("Wallet")} — {t("Orders")}</p>
                  {myLedger.filter((l) => ["deposit", "purchase", "refund", "commission", "adjust"].includes(l.kind)).length === 0 && (
                    <p className="text-sm text-muted-foreground">No wallet transactions yet.</p>
                  )}
                  <div className="space-y-2">
                    {myLedger.filter((l) => ["deposit", "purchase", "refund", "commission", "adjust"].includes(l.kind)).map((l) => (
                      <WalletRow key={l.id} entry={l} />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        )}

        <TabsContent value="chat" className="mt-4">
          <CustomerChat me={me} />
        </TabsContent>

        {/* ── Support tickets (F6) ── */}
        <TabsContent value="support" className="mt-4">
          <SupportPanel
            tickets={myTickets}
            me={{ id: me.id, name: me.name, email: me.email }}
            defaultOrderId={orders[0]?.id}
          />
        </TabsContent>

        {/* ── Refer & Earn (F9) ── */}
        {settings.referral.enabled && (
          <TabsContent value="refer" className="mt-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="pt-6">
                <CardContent className="text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Your referral code")}</p>
                  <p className="mt-2 select-all rounded-xl bg-accent px-6 py-3 font-mono text-2xl font-extrabold tracking-widest text-primary">
                    {me.referralCode ?? "—"}
                  </p>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Friends get <b>{settings.referral.friendPercent}% off</b> · you earn <b>{settings.referral.earnerPercent}% commission</b> to your wallet when they pay.
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        const link = `${window.location.origin}/?ref=${me.referralCode ?? ""}`;
                        try {
                          await navigator.clipboard.writeText(link);
                          toast.success("Referral link copied!");
                        } catch {
                          toast.error(link);
                        }
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" /> {t("Share your link")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
              <Card className="pt-6">
                <CardContent>
                  <p className="mb-3 font-bold">{t("Your earnings")}</p>
                  {myLedger.filter((l) => l.kind === "commission").length === 0 && (
                    <p className="text-sm text-muted-foreground">No commission yet — share your code!</p>
                  )}
                  <div className="space-y-2">
                    {myLedger.filter((l) => l.kind === "commission").map((l) => <WalletRow key={l.id} entry={l} />)}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        )}

        {/* ── Wishlist ── */}
        <TabsContent value="wishlist" className="mt-4">
          {wishProducts.length === 0 ? (
            <EmptyState
              icon={<Heart className="h-6 w-6" />}
              title="Your wishlist is empty"
              text="Tap the heart on any product to save it for later."
              actionLabel={t("Shop")}
              actionTo="/shop"
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {wishProducts.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </TabsContent>

        {/* ── Profile ── */}
        <TabsContent value="profile" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <ProfileForm name={user.name} phone={user.phone} email={user.email} onSave={updateProfile} />
            <PasswordForm onChange={changePassword} />
          </div>
        </TabsContent>
      </Tabs>

      {/* Order detail dialog */}
      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span className="font-mono">{detail.code}</span> <StatusBadge status={detail.status} />
                </DialogTitle>
              </DialogHeader>
              <OrderTimeline status={detail.status} />
              <OrderItems order={detail} />
              <Separator />
              <div className="flex justify-between text-base font-extrabold"><span>{t("Total")}</span><span>{tk(detail.total)}</span></div>
              <InvoiceSheet order={detail} />
              <Button variant="outline" className="no-print" onClick={() => window.print()}>Print invoice</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WalletRow({ entry }: { entry: LedgerEntry }) {
  const positive = entry.amount >= 0;
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
      <div className="min-w-0">
        <p className="truncate font-semibold capitalize">{entry.kind.replace("_", " ")}{entry.note ? ` — ${entry.note}` : ""}</p>
        <p className="text-xs text-muted-foreground">{formatDateTime(entry.at)}</p>
      </div>
      <span className={positive ? "font-extrabold text-emerald-600 dark:text-emerald-400" : "font-extrabold text-destructive"}>
        {positive ? "+" : "−"}৳{Math.abs(entry.amount).toLocaleString("en-US")}
      </span>
    </div>
  );
}

function SupportPanel({ tickets, me, defaultOrderId }: {
  tickets: Ticket[];
  me: { id: string; name: string; email: string };
  defaultOrderId?: string;
}) {
  const { t } = useT();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 5) return toast.error("Subject too short");
    if (message.trim().length < 10) return toast.error("Please describe the issue a bit more");
    const ticket: Ticket = {
      id: uid("tkt"),
      code: `TK-${Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "").padEnd(6, "X").slice(0, 6)}`,
      userId: me.id,
      name: me.name,
      email: me.email,
      orderId: defaultOrderId,
      subject: subject.trim(),
      status: "open",
      replies: [{ by: me.name, role: "customer", text: message.trim(), at: new Date().toISOString() }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await db.put("tickets", ticket);
    await db.logActivity(me.email, "Support ticket opened", ticket.code);
    setSubject("");
    setMessage("");
    toast.success(`Ticket ${ticket.code} created — we usually reply within a few hours.`);
  };

  const reply = async (ticket: Ticket) => {
    if (replyText.trim().length < 2) return;
    const replies = [...ticket.replies, { by: me.name, role: "customer" as const, text: replyText.trim(), at: new Date().toISOString() }];
    await db.patch("tickets", ticket.id, { replies, status: "open", updatedAt: new Date().toISOString() });
    setReplyText("");
    toast.success("Reply sent");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Card className="pt-6">
        <CardContent>
          <p className="mb-3 flex items-center gap-2 font-bold"><LifeBuoy className="h-4 w-4 text-primary" /> {t("Open a support ticket")}</p>
          <form onSubmit={create} className="space-y-3">
            <div className="space-y-1.5">
              <Label>{t("Subject")}</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Key not activating" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("Message")}</Label>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} placeholder="Describe the issue + your order code" />
            </div>
            <Button type="submit" className="w-full">{t("New Ticket")}</Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {tickets.length === 0 && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No tickets yet.</p>}
        {tickets.map((tk2) => (
          <Card key={tk2.id} className="pt-0">
            <CardContent className="p-0">
              <button
                className="flex w-full flex-wrap items-center gap-2 px-4 py-3 text-left hover:bg-muted/40"
                onClick={() => setOpenId(openId === tk2.id ? null : tk2.id)}
              >
                <span className="font-mono text-xs font-bold">{tk2.code}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{tk2.subject}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  tk2.status === "open" ? "bg-amber-500/15 text-amber-700 dark:text-amber-400" :
                  tk2.status === "answered" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" :
                  "bg-muted text-muted-foreground"
                }`}>{tk2.status}</span>
              </button>
              {openId === tk2.id && (
                <div className="space-y-3 border-t border-border px-4 py-3">
                  {tk2.replies.map((r, i) => (
                    <div key={i} className={r.role === "staff" ? "rounded-xl bg-accent px-3 py-2" : "rounded-xl border border-border px-3 py-2"}>
                      <p className="text-[11px] font-bold text-muted-foreground">{r.by} · {formatDateTime(r.at)}</p>
                      <p className="mt-1 text-sm">{r.text}</p>
                    </div>
                  ))}
                  {tk2.status !== "closed" && (
                    <div className="flex gap-2">
                      <Input value={openId === tk2.id ? replyText : ""} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a reply…" />
                      <Button size="sm" className="shrink-0" onClick={() => void reply(tk2)}>Send</Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ProfileForm({ name, phone, email, onSave }: {
  name: string;
  phone: string;
  email: string;
  onSave: (patch: { name?: string; phone?: string }) => Promise<{ ok: boolean; error?: string }>;
}) {
  const { t } = useT();
  const [n, setN] = useState(name);
  const [p, setP] = useState(phone);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (n.trim().length < 3) return toast.error("Name too short");
    setBusy(true);
    const res = await onSave({ name: n.trim(), phone: p.trim() });
    setBusy(false);
    if (res.ok) toast.success("Profile updated");
    else toast.error(res.error ?? "Update failed");
  };

  return (
    <Card className="pt-6">
      <CardContent>
        <p className="mb-4 font-bold">{t("Profile details")}</p>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pf-name">{t("Full name")}</Label>
            <Input id="pf-name" value={n} onChange={(e) => setN(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-phone">{t("Mobile number")}</Label>
            <Input id="pf-phone" value={p} onChange={(e) => setP(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Email")}</Label>
            <Input value={email} disabled />
          </div>
          <Button type="submit" disabled={busy}>{busy ? "…" : t("Save changes")}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PasswordForm({ onChange }: { onChange: (current: string, next: string) => Promise<{ ok: boolean; error?: string }> }) {
  const { t } = useT();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 6) return toast.error("New password must be at least 6 characters");
    setBusy(true);
    const res = await onChange(cur, next);
    setBusy(false);
    if (res.ok) {
      toast.success("Password changed");
      setCur("");
      setNext("");
    } else toast.error(res.error ?? "Failed");
  };

  return (
    <Card className="pt-6" key="pw-form">
      <CardContent>
        <p className="mb-4 font-bold">{t("Change password")}</p>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pw-cur">Current password</Label>
            <Input id="pw-cur" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pw-next">New password</Label>
            <Input id="pw-next" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
          </div>
          <Button type="submit" disabled={busy}>{busy ? "…" : t("Save changes")}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
