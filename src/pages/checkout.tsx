// Checkout — 3 steps: contact info → payment → review & place.
// Methods: bKash/Nagad/Rocket (manual TrxID), Card (sandbox gateway),
// WhatsApp order, Wallet balance (F7).
// Extras: reseller pricing (F2), referral codes (F9), loyalty points (F10),
// gift orders (F14). Totals always recomputed from catalog data (tamper-safe).

import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  Copy,
  Gift,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Star,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ProductArt } from "@/components/site/product-art";
import { useCart } from "@/context/cart";
import { useAuth } from "@/context/auth";
import { useT } from "@/context/lang";
import { useFmt } from "@/context/currency";
import { db, useData, useSettings } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import {
  applyCoupon,
  computeCharges,
  isValidBdPhone,
  isValidEmail,
  luhnValid,
  normalizeBdPhone,
} from "@/lib/checkout";
import { formatCardNumber, formatExpiry, METHOD_META, validateCard } from "@/lib/payment";
import { makeOrderCode, uid } from "@/data/ids";
import { notifyOrderPlaced } from "@/lib/notify";
import { cn } from "@/lib/utils";
import type { Coupon, LedgerEntry, Order, PaymentMethod } from "@/data/types";

const STEPS = ["Your Info", "Payment", "Review"] as const;

export function CheckoutPage() {
  usePageMeta("Checkout", undefined, undefined, { noindex: true });
  const { t } = useT();
  const { fmt } = useFmt();
  const { priced, clearCart, couponCode, setCouponCode } = useCart();
  const coupons = useData("coupons");
  const users = useData("users");
  const settings = useSettings();
  const { user, isSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [placing, setPlacing] = useState(false);

  // Contact
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [note, setNote] = useState("");

  // Payment
  const enabled: PaymentMethod[] = [
    ...(settings.payments.bkash.enabled ? (["bkash"] as const) : []),
    ...(settings.payments.nagad.enabled ? (["nagad"] as const) : []),
    ...(settings.payments.rocket.enabled ? (["rocket"] as const) : []),
    ...(settings.payments.card.enabled ? (["card"] as const) : []),
    ...(settings.payments.whatsapp.enabled ? (["whatsapp"] as const) : []),
    ...(settings.wallet.enabled && user && (user.balance ?? 0) > 0 ? (["wallet"] as const) : []),
  ];
  const [method, setMethod] = useState<PaymentMethod>(enabled[0] ?? "bkash");
  const [trxId, setTrxId] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvc: "" });

  // F9 referral / F10 points / F14 gift
  const [referralInput, setReferralInput] = useState("");
  const [referralApplied, setReferralApplied] = useState<string | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const [isGift, setIsGift] = useState(false);
  const [giftEmail, setGiftEmail] = useState("");
  const [giftMessage, setGiftMessage] = useState("");

  const me = user ? users.find((u) => u.id === user.id) : undefined;
  const coupon = coupons.find((c) => c.code === (couponCode ?? "").toUpperCase());

  const resellerPercent =
    settings.reseller.enabled && (me?.role === "reseller" || me?.isReseller) ? settings.reseller.discountPercent : 0;
  const referralPercent =
    settings.referral.enabled && referralApplied ? settings.referral.friendPercent : 0;
  const pointsRedeemable =
    settings.loyalty.enabled && me ? Math.min(me.points ?? 0, Math.floor((me.points ?? 0))) : 0;
  const pointsToUse = usePoints ? pointsRedeemable : 0;

  const charges = useMemo(
    () =>
      computeCharges({
        lines: priced,
        coupon,
        resellerPercent,
        referralPercent,
        pointsToRedeem: pointsToUse,
        pointValue: settings.loyalty.redeemValue,
      }),
    [priced, coupon, resellerPercent, referralPercent, pointsToUse, settings.loyalty.redeemValue],
  );

  const mobileNumber =
    method === "bkash" ? settings.payments.bkash.number :
    method === "nagad" ? settings.payments.nagad.number :
    method === "rocket" ? settings.payments.rocket.number : "";

  const infoErrors = {
    name: name.trim().length < 3 ? t("Please enter your full name") : null,
    phone: !isValidBdPhone(phone) ? t("Enter a valid BD mobile (e.g. 01712345678)") : null,
    email: !isValidEmail(email) ? t("Enter a valid email (for delivery & receipt)") : null,
  };
  const infoValid = !infoErrors.name && !infoErrors.phone && !infoErrors.email;

  const paymentValid = (() => {
    if (method === "bkash" || method === "nagad" || method === "rocket")
      return trxId.trim().length >= 6 && isValidBdPhone(senderPhone);
    if (method === "card") return validateCard(card) === null;
    if (method === "wallet") return !!me && (me.balance ?? 0) >= charges.total;
    return method === "whatsapp";
  })();

  const applyReferral = () => {
    if (!settings.referral.enabled) return;
    const code = referralInput.trim().toUpperCase();
    if (!code) return;
    const owner = users.find((u) => (u.referralCode ?? "").toUpperCase() === code && (!me || u.id !== me.id));
    if (!owner) {
      toast.error("Referral code not found");
      return;
    }
    setReferralApplied(code);
    toast.success(`Referral applied — ${settings.referral.friendPercent}% off!`);
  };

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(mobileNumber.replace(/-/g, ""));
      toast.success("Number copied — open your mobile banking app now");
    } catch {
      toast.error("Couldn't copy — please note it down");
    }
  };

  const buildOrder = (): Order => {
    const nowIso = new Date().toISOString();
    const isMobile = method === "bkash" || method === "nagad" || method === "rocket";
    return {
      id: uid("ord"),
      code: makeOrderCode(),
      userId: user?.id ?? null,
      customer: { name: name.trim(), phone: normalizeBdPhone(phone), email: email.trim(), note: note.trim() || undefined },
      items: priced.map((l) => ({ productId: l.productId, name: l.product.name, plan: l.plan, qty: l.qty, price: l.unitPrice })),
      subtotal: charges.subtotal,
      discount: charges.discount,
      total: charges.total,
      couponCode: charges.couponDiscount > 0 && coupon ? coupon.code : undefined,
      payment: {
        method,
        state: method === "whatsapp" ? "unpaid" : method === "card" || method === "wallet" ? "paid" : "awaiting_verification",
        trxId: isMobile ? trxId.trim().toUpperCase() : undefined,
        senderPhone: isMobile ? normalizeBdPhone(senderPhone) : undefined,
        cardLast4: method === "card" ? card.number.replace(/\D/g, "").slice(-4) : undefined,
        paidAt: method === "card" || method === "wallet" ? nowIso : undefined,
      },
      status: method === "card" || method === "wallet" ? "confirmed" : "pending",
      createdAt: nowIso,
      updatedAt: nowIso,
      resellerDiscount: resellerPercent > 0 ? charges.resellerDiscount : undefined,
      pointsRedeemed: pointsToUse > 0 ? pointsToUse : undefined,
      referralCode: referralApplied ?? undefined,
      gift: isGift && giftEmail.trim() ? { recipientEmail: giftEmail.trim(), message: giftMessage.trim() || undefined } : undefined,
    };
  };

  const placeOrder = async () => {
    setPlacing(true);
    try {
      const order = buildOrder();
      await db.put("orders", order);

      // coupon usage
      if (charges.couponDiscount > 0 && coupon) await db.patch("coupons", coupon.id, { usedCount: coupon.usedCount + 1 });

      // wallet payment (F7): debit + ledger
      if (method === "wallet" && me) {
        await db.patch("users", me.id, { balance: (me.balance ?? 0) - charges.total });
        const entry: LedgerEntry = {
          id: uid("led"),
          userId: me.id,
          kind: "purchase",
          amount: -charges.total,
          note: `Order ${order.code}`,
          orderId: order.id,
          at: nowIso(),
        };
        await db.put("ledger", entry);
      }

      // points redeem (F10)
      if (pointsToUse > 0 && me) {
        await db.patch("users", me.id, { points: (me.points ?? 0) - pointsToUse });
        await db.put("ledger", {
          id: uid("led"),
          userId: me.id,
          kind: "points_redeem",
          amount: -pointsToUse,
          note: `Order ${order.code}`,
          orderId: order.id,
          at: nowIso(),
        } as LedgerEntry);
      }

      // referral commission — granted when payment is confirmed (admin flow) or instantly for card/wallet
      if (referralApplied && (method === "card" || method === "wallet")) await grantReferral(order);

      await db.logActivity(order.customer.email, `Placed order ${order.code}`, `${charges.total}৳ via ${order.payment.method}`);
      void notifyOrderPlaced(order);

      // cart snapshot for abandoned-cart recovery (F15)
      await db.put("cartSnapshots", {
        id: uid("crt"),
        contact: email.trim(),
        userId: user?.id,
        items: priced.map((l) => ({ productId: l.productId, name: l.product.name, plan: l.plan, qty: l.qty, price: l.unitPrice })),
        value: charges.total,
        reminded: false,
        updatedAt: new Date().toISOString(),
      });

      clearCart();
      setCouponCode(null);

      if (method === "whatsapp") {
        const lines = priced.map((l) => `• ${l.product.name} (${l.plan}) ×${l.qty}`).join("\n");
        const msg = encodeURIComponent(
          `Hello ${settings.siteName}! I placed order ${order.code}:\n${lines}\nTotal: ৳${order.total.toLocaleString("en-US")}\nName: ${order.customer.name}\nPhone: ${order.customer.phone}`,
        );
        window.open(`https://wa.me/${settings.payments.whatsapp.number}?text=${msg}`, "_blank");
      }
      toast.success(`Order ${order.code} placed!`);
      navigate(`/order/${order.code}`);
    } finally {
      setPlacing(false);
    }
  };

  async function grantReferral(order: Order) {
    if (!referralApplied) return;
    const s = settings;
    if (!s.referral.enabled) return;
    const owner = users.find((u) => (u.referralCode ?? "").toUpperCase() === referralApplied);
    if (!owner) return;
    const commission = Math.round((order.total * s.referral.earnerPercent) / 100);
    await db.patch("users", owner.id, { balance: (owner.balance ?? 0) + commission });
    await db.put("ledger", {
      id: uid("led"),
      userId: owner.id,
      kind: "commission",
      amount: commission,
      note: `Referral commission — ${order.code} (${s.referral.earnerPercent}%)`,
      orderId: order.id,
      at: new Date().toISOString(),
    } as LedgerEntry);
    await db.logActivity("system", `Referral commission ৳${commission} → ${owner.email}`, order.code);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  if (priced.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-extrabold">{t("Your cart is empty")}</h1>
        <p className="mt-2 text-muted-foreground">{t("Add some genuine digital products and they'll show up here.")}</p>
        <Button asChild className="mt-6"><Link to="/shop">{t("Shop")}</Link></Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">{t("Checkout")}</h1>

      {/* Stepper */}
      <div className="mt-6 flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-1 items-center gap-2">
            <div
              className={cn(
                "grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold transition",
                i < step ? "bg-primary text-primary-foreground" : i === step ? "bg-primary text-primary-foreground ring-4 ring-primary/20" : "bg-muted text-muted-foreground",
              )}
            >
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span className={cn("hidden text-sm font-semibold sm:block", i === step ? "text-foreground" : "text-muted-foreground")}>{t(s)}</span>
            {i < STEPS.length - 1 && <div className={cn("h-0.5 flex-1 rounded", i < step ? "bg-primary" : "bg-border")} />}
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          {/* ── Step 1: info ── */}
          {step === 0 && (
            <Card className="pt-6">
              <CardContent className="space-y-4">
                <h2 className="font-extrabold">{t("Contact & delivery details")}</h2>
                {!user && (
                  <p className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
                    {t("Ordering as guest.")} <Link to="/auth?redirect=/checkout" className="font-bold underline">{t("Sign in")}</Link> {t("to keep your order history & license keys in one place.")}
                  </p>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="co-name">{t("Full name")}</Label>
                    <Input id="co-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Full name")} />
                    {infoErrors.name && <p className="text-xs font-medium text-destructive">{infoErrors.name}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="co-phone">{t("Mobile number")}</Label>
                    <Input id="co-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" inputMode="tel" />
                    {infoErrors.phone && <p className="text-xs font-medium text-destructive">{infoErrors.phone}</p>}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="co-email">{t("Email")}</Label>
                  <Input id="co-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
                  {infoErrors.email && <p className="text-xs font-medium text-destructive">{infoErrors.email}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="co-note">{t("Order note (optional)")}</Label>
                  <Textarea id="co-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
                </div>
                <Button size="lg" className="w-full sm:w-auto" disabled={!infoValid} onClick={() => setStep(1)}>
                  {t("Continue to payment")} <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* ── Step 2: payment ── */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Rewards & referral (F2/F9/F10) */}
              {(settings.reseller.enabled || settings.referral.enabled || settings.loyalty.enabled) && (
                <Card className="pt-6">
                  <CardContent className="space-y-3">
                    <h2 className="font-extrabold">Rewards & discounts</h2>
                    {resellerPercent > 0 && (
                      <p className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        <BadgeCheck className="h-4 w-4" /> {t("Reseller discount")} active — {resellerPercent}% off
                      </p>
                    )}
                    {settings.referral.enabled && (
                      <div className="flex flex-wrap items-center gap-2">
                        {referralApplied ? (
                          <span className="rounded-lg bg-accent px-3 py-1.5 text-sm font-bold text-accent-foreground">
                            {t("Referral discount")}: {referralApplied} (-{settings.referral.friendPercent}%)
                          </span>
                        ) : (
                          <>
                            <Input
                              value={referralInput}
                              onChange={(e) => setReferralInput(e.target.value)}
                              placeholder="Referral code"
                              className="h-9 w-44 uppercase"
                            />
                            <Button variant="outline" size="sm" className="h-9" onClick={applyReferral}>{t("Apply")}</Button>
                          </>
                        )}
                      </div>
                    )}
                    {settings.loyalty.enabled && pointsRedeemable > 0 && (
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
                        <span className="flex items-center gap-2 text-sm font-semibold">
                          <Star className="h-4 w-4 text-star" /> {t("Use my points")} — {me!.points} pts = ৳{pointsRedeemable * settings.loyalty.redeemValue}
                        </span>
                        <Switch checked={usePoints} onCheckedChange={setUsePoints} aria-label="Use loyalty points" />
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <Card className="pt-6">
                <CardContent className="space-y-4">
                  <h2 className="font-extrabold">{t("Choose payment method")}</h2>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {enabled.map((m) => {
                      const meta = METHOD_META[m];
                      const active = method === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMethod(m)}
                          className={cn(
                            "flex flex-col items-center gap-1.5 rounded-xl border-2 px-3 py-3.5 text-center transition",
                            active ? "border-primary bg-accent" : "border-border hover:border-primary/50",
                          )}
                        >
                          <span className="grid h-8 w-8 place-items-center rounded-full text-white" style={{ backgroundColor: meta.color }}>
                            {m === "whatsapp" ? <MessageCircle className="h-4 w-4" /> :
                             m === "wallet" ? <Wallet className="h-4 w-4" /> :
                             m === "card" ? <span className="text-[10px] font-bold">VISA</span> :
                             <span className="text-xs font-extrabold">{meta.label.slice(0, 1)}</span>}
                          </span>
                          <span className="text-sm font-bold">{m === "wallet" ? t("Pay with wallet") : meta.label}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {m === "wallet" && me ? `৳${(me.balance ?? 0).toLocaleString("en-US")}` : meta.tagline}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Mobile banking panel */}
              {(method === "bkash" || method === "nagad" || method === "rocket") && (
                <Card className="pt-6">
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3" style={{ backgroundColor: METHOD_META[method].soft }}>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: METHOD_META[method].color }}>
                          Send Money to {METHOD_META[method].label} ({settings.payments[method].accountType})
                        </p>
                        <p className="text-xl font-extrabold tracking-wide">{mobileNumber}</p>
                        <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
                          Amount to send: <span className="font-extrabold text-foreground">৳{charges.total.toLocaleString("en-US")}</span>
                        </p>
                      </div>
                      <Button variant="outline" size="sm" onClick={copyNumber}><Copy className="h-3.5 w-3.5" /> {t("Copy")}</Button>
                    </div>
                    <p className="rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">{settings.payments.instructions}</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="trx">TrxID</Label>
                        <Input id="trx" value={trxId} onChange={(e) => setTrxId(e.target.value)} placeholder="e.g. 9A7B2C3D4E" className="uppercase" autoComplete="off" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="sender">{t("Your")} {METHOD_META[method].label} {t("Mobile number").toLowerCase()}</Label>
                        <Input id="sender" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" />
                      </div>
                    </div>
                    <p className="flex items-start gap-2 text-xs text-muted-foreground">
                      <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      We verify manually within minutes (9am–11pm). Wrong TrxIDs delay your delivery.
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Card panel */}
              {method === "card" && (
                <Card className="pt-6">
                  <CardContent className="space-y-4">
                    <div className="rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                      <p className="font-bold">Secure card checkout</p>
                      <p className="mt-0.5 text-xs">{settings.payments.card.note}</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cc-num">Card number</Label>
                      <Input id="cc-num" value={card.number} onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })} placeholder="4242 4242 4242 4242" inputMode="numeric" autoComplete="cc-number" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cc-name">Name on card</Label>
                      <Input id="cc-name" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} autoComplete="cc-name" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="cc-exp">Expiry (MM/YY)</Label>
                        <Input id="cc-exp" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })} placeholder="12/28" inputMode="numeric" autoComplete="cc-exp" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="cc-cvc">CVC</Label>
                        <Input id="cc-cvc" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="123" inputMode="numeric" autoComplete="cc-csc" />
                      </div>
                    </div>
                    {card.number && !luhnValid(card.number.replace(/\D/g, "")) && (
                      <p className="text-xs font-medium text-destructive">Card number is invalid — check the digits.</p>
                    )}
                    <p className="text-xs text-muted-foreground">Sandbox tip: 4242 4242 4242 4242, any future expiry, any CVC.</p>
                  </CardContent>
                </Card>
              )}

              {/* WhatsApp panel */}
              {method === "whatsapp" && (
                <Card className="pt-6">
                  <CardContent>
                    <div className="rounded-xl px-4 py-3" style={{ backgroundColor: METHOD_META.whatsapp.soft }}>
                      <p className="font-bold text-emerald-900 dark:text-emerald-200">Order via WhatsApp</p>
                      <p className="mt-1 text-sm text-emerald-800/80 dark:text-emerald-300/80">
                        Your order will be created instantly, and WhatsApp will open with your order summary pre-written.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Wallet panel */}
              {method === "wallet" && me && (
                <Card className="pt-6">
                  <CardContent>
                    <div className="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
                      <p className="font-bold"> Wallet payment</p>
                      <p>Balance ৳{(me.balance ?? 0).toLocaleString("en-US")} → order ৳{charges.total.toLocaleString("en-US")} → new balance ৳{Math.max(0, (me.balance ?? 0) - charges.total).toLocaleString("en-US")}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Gift (F14) */}
              <Card className="pt-6">
                <CardContent className="space-y-3">
                  <Label className="flex items-center gap-2 text-sm font-semibold">
                    <Gift className="h-4 w-4 text-primary" /> {t("This is a gift")}
                    <Switch checked={isGift} onCheckedChange={setIsGift} aria-label="Gift order" />
                  </Label>
                  {isGift && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>{t("Gift recipient email")}</Label>
                        <Input value={giftEmail} onChange={(e) => setGiftEmail(e.target.value)} placeholder="friend@email.com" type="email" />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("Gift message (optional)")}</Label>
                        <Input value={giftMessage} onChange={(e) => setGiftMessage(e.target.value)} placeholder="Eid Mubarak!" />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="flex gap-3">
                <Button variant="outline" size="lg" onClick={() => setStep(0)}><ArrowLeft className="h-4 w-4" /> {t("Back")}</Button>
                <Button size="lg" className="flex-1" disabled={!paymentValid} onClick={() => setStep(2)}>
                  {t("Review order")} <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* ── Step 3: review ── */}
          {step === 2 && (
            <div className="space-y-4">
              <Card className="pt-6">
                <CardContent className="space-y-4">
                  <h2 className="font-extrabold">{t("Review order")}</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-border p-3 text-sm">
                      <p className="mb-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Delivering to")}</p>
                      <p className="font-bold">{name}</p>
                      <p className="text-muted-foreground">{normalizeBdPhone(phone)} · {email}</p>
                      {isGift && giftEmail && <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-primary"><Gift className="h-3 w-3" /> Gift → {giftEmail}</p>}
                    </div>
                    <div className="rounded-xl border border-border p-3 text-sm">
                      <p className="mb-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Payment")}</p>
                      <p className="font-bold">{method === "wallet" ? t("Pay with wallet") : METHOD_META[method].label}</p>
                      {method === "card" && <p className="text-muted-foreground">Card ending {card.number.replace(/\D/g, "").slice(-4)}</p>}
                      {method === "wallet" && me && <p className="text-muted-foreground">Wallet balance ৳{(me.balance ?? 0).toLocaleString("en-US")}</p>}
                      {(method === "bkash" || method === "nagad" || method === "rocket") && (
                        <p className="text-muted-foreground">TrxID: {trxId.toUpperCase()}</p>
                      )}
                    </div>
                  </div>
                  <Separator />
                  <div className="space-y-3">
                    {priced.map((l) => (
                      <div key={`${l.productId}|${l.plan}`} className="flex items-center gap-3">
                        <ProductArt product={l.product} className="h-12 w-12 shrink-0 rounded-lg" iconSize="text-sm" showName={false} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold">{l.product.name}</p>
                          <p className="text-xs text-muted-foreground">{l.plan} × {l.qty}</p>
                        </div>
                        <span className="text-sm font-extrabold">{fmt(l.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-start gap-2 rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {t("After placing the order")} {method === "card" || method === "wallet" ? t("your payment completes instantly") : t("our team verifies your payment")} — {t("Get delivery").toLowerCase()} {t("My Orders").toLowerCase()}.
              </div>

              <div className="flex gap-3">
                <Button variant="outline" size="lg" onClick={() => setStep(1)} disabled={placing}><ArrowLeft className="h-4 w-4" /> {t("Back")}</Button>
                <Button size="lg" className="flex-1" onClick={placeOrder} disabled={placing}>
                  {placing ? "…" : `${t("Place order")} · ৳${charges.total.toLocaleString("en-US")}`}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* ── Summary sidebar ── */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card className="pt-6">
            <CardContent className="space-y-3">
              <h2 className="font-extrabold">{t("Summary")}</h2>
              <div className="max-h-48 space-y-2 overflow-y-auto pr-1 text-sm">
                {priced.map((l) => (
                  <div key={`${l.productId}|${l.plan}`} className="flex justify-between gap-2">
                    <span className="min-w-0 truncate text-muted-foreground">{l.product.name} <span className="text-xs">({l.plan}) ×{l.qty}</span></span>
                    <span className="shrink-0 font-semibold">{fmt(l.lineTotal)}</span>
                  </div>
                ))}
              </div>
              <Separator />
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground"><span>{t("Subtotal")}</span><span className="font-semibold text-foreground">{fmt(charges.subtotal)}</span></div>
                {charges.couponDiscount > 0 && <div className="flex justify-between text-primary"><span>{t("Coupon discount")} {coupon?.code}</span><span className="font-semibold">-{fmt(charges.couponDiscount)}</span></div>}
                {charges.resellerDiscount > 0 && <div className="flex justify-between text-emerald-600 dark:text-emerald-400"><span>{t("Reseller discount")}</span><span className="font-semibold">-{fmt(charges.resellerDiscount)}</span></div>}
                {charges.referralDiscount > 0 && <div className="flex justify-between text-sky-600 dark:text-sky-400"><span>{t("Referral discount")}</span><span className="font-semibold">-{fmt(charges.referralDiscount)}</span></div>}
                {charges.pointsDiscount > 0 && <div className="flex justify-between text-star"><span>{t("Points discount")} ({pointsToUse} pts)</span><span className="font-semibold">-{fmt(charges.pointsDiscount)}</span></div>}
                <Separator />
                <div className="flex justify-between text-lg font-extrabold"><span>{t("Total")}</span><span className="text-primary">{fmt(charges.total)}</span></div>
              </div>
              {!couponCode && (
                <Button variant="ghost" size="sm" className="w-full" asChild>
                  <Link to="/cart">＋ {t("Coupon code")}</Link>
                </Button>
              )}
              {isSuperAdmin && <p className="text-center text-[10px] text-muted-foreground">Mode check</p>}
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><BadgeCheck className="h-3.5 w-3.5 text-primary" /> {t("100% Genuine")} · {t("Full Warranty")}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export type { Coupon };
