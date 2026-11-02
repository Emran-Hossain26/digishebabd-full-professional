// Checkout / pricing logic — pure functions, unit-testable.
// NOTE: totals are always recomputed here from product data (never trusted
// from the client cart display), so tampered UI values can't change the price.

import type { Coupon, Plan, Product } from "@/data/types";

export type CartLine = { productId: string; plan: string; qty: number };

export type PricedLine = CartLine & {
  product: Product;
  unitPrice: number;
  lineTotal: number;
};

/** Resolve a plan by label; falls back to the cheapest plan. */
export function resolvePlan(plans: Plan[], label: string): Plan | null {
  if (plans.length === 0) return null;
  return plans.find((p) => p.label === label) ?? plans.reduce((a, b) => (a.price <= b.price ? a : b));
}

/** Build priced lines, dropping anything unavailable (product gone / no plan). */
export function priceLines(lines: CartLine[], products: Product[]): PricedLine[] {
  const out: PricedLine[] = [];
  for (const line of lines) {
    const product = products.find((p) => p.id === line.productId);
    if (!product) continue;
    const plan = resolvePlan(product.plans, line.plan);
    if (!plan) continue;
    const qty = Math.max(1, Math.min(99, Math.floor(line.qty) || 1));
    out.push({ ...line, qty, product, unitPrice: plan.price, lineTotal: plan.price * qty });
  }
  return out;
}

export type CouponResult =
  | { ok: true; discount: number; coupon: Coupon }
  | { ok: false; reason: string };

export function applyCoupon(coupon: Coupon | undefined, subtotal: number, now = new Date()): CouponResult {
  if (!coupon) return { ok: false, reason: "Invalid coupon code" };
  if (!coupon.active) return { ok: false, reason: "This coupon is no longer active" };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < now) return { ok: false, reason: "This coupon has expired" };
  if (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit)
    return { ok: false, reason: "This coupon has reached its usage limit" };
  if (subtotal < coupon.minOrder)
    return { ok: false, reason: `Minimum order ৳${coupon.minOrder.toLocaleString("en-US")} required` };
  const discount =
    coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal);
  return { ok: true, discount, coupon };
}

export type Totals = { subtotal: number; discount: number; total: number };

export function computeTotals(
  lines: PricedLine[],
  coupon: Coupon | undefined,
): Totals {
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const res = applyCoupon(coupon, subtotal);
  const discount = res.ok ? res.discount : 0;
  return { subtotal, discount, total: Math.max(0, subtotal - discount) };
}

// ─── Extended pricing chain (F2 reseller · F9 referral · F10 points) ───────

export type ChargeInput = {
  lines: PricedLine[];
  coupon?: Coupon;
  resellerPercent?: number; // 0 when buyer isn't a reseller / feature off
  referralPercent?: number; // 0 when no valid referral code applied
  pointsToRedeem?: number; // count of points the customer spends
  pointValue?: number; // ৳ per point (settings.loyalty.redeemValue)
};

export type ChargeBreakdown = {
  subtotal: number;
  couponDiscount: number;
  resellerDiscount: number;
  referralDiscount: number;
  pointsDiscount: number;
  discount: number; // sum of all discounts
  total: number;
};

/** Full discount chain: coupon → reseller → referral → points, capped at subtotal. */
export function computeCharges(input: ChargeInput): ChargeBreakdown {
  const subtotal = input.lines.reduce((s, l) => s + l.lineTotal, 0);
  const coupon = applyCoupon(input.coupon, subtotal);
  const couponDiscount = coupon.ok ? coupon.discount : 0;

  let running = subtotal - couponDiscount;
  const resellerDiscount = Math.round((running * Math.max(0, input.resellerPercent ?? 0)) / 100);
  running -= resellerDiscount;
  const referralDiscount = Math.round((running * Math.max(0, input.referralPercent ?? 0)) / 100);
  running -= referralDiscount;

  const maxPointsValue = Math.floor(running);
  const pointsDiscount = Math.min(
    maxPointsValue,
    Math.max(0, Math.floor(input.pointsToRedeem ?? 0)) * Math.max(0, input.pointValue ?? 0),
  );

  const discount = Math.min(subtotal, couponDiscount + resellerDiscount + referralDiscount + pointsDiscount);
  return {
    subtotal,
    couponDiscount,
    resellerDiscount,
    referralDiscount,
    pointsDiscount,
    discount,
    total: subtotal - discount,
  };
}

/** Flash-sale (F11) effective price for a product right now. */
export function activeSalePrice(p: { sale?: { price: number; startsAt: string; endsAt: string } }, now = new Date()): number | null {
  if (!p.sale) return null;
  const t = now.getTime();
  if (t < new Date(p.sale.startsAt).getTime() || t > new Date(p.sale.endsAt).getTime()) return null;
  return p.sale.price;
}

/** Cheapest display price honouring an active flash sale. */
export function displayMinPrice(p: { plans: { price: number }[]; sale?: { price: number; startsAt: string; endsAt: string } }, now = new Date()): number {
  const base = minPrice(p.plans);
  const sale = activeSalePrice(p, now);
  return sale !== null && sale < base ? sale : base;
}

function minPrice(plans: { price: number }[]): number {
  return plans.length ? Math.min(...plans.map((p) => p.price)) : 0;
}

// ─── Validation ────────────────────────────────────────────────────────────

/** Bangladeshi mobile number: 01XXXXXXXXX (11 digits, 01[3-9]......) */
export const BD_PHONE_RE = /^01[3-9]\d{8}$/;

export function normalizeBdPhone(raw: string): string {
  let v = raw.replace(/[^\d]/g, "");
  if (v.startsWith("880")) v = v.slice(3);
  if (v.length === 10 && v.startsWith("1")) v = "0" + v;
  return v;
}

export function isValidBdPhone(raw: string): boolean {
  return BD_PHONE_RE.test(normalizeBdPhone(raw));
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/** Luhn checksum for card numbers. */
export function luhnValid(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    const ch = digits[i];
    if (ch === undefined) return false;
    let d = Number(ch);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function cardBrand(cardNumber: string): "visa" | "mastercard" | "unknown" {
  const d = cardNumber.replace(/\D/g, "");
  if (/^4/.test(d)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "mastercard";
  return "unknown";
}
