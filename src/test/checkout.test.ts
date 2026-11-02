import { describe, it, expect } from "vitest";
import {
  activeSalePrice,
  applyCoupon,
  computeCharges,
  computeTotals,
  isValidBdPhone,
  luhnValid,
  normalizeBdPhone,
  priceLines,
  resolvePlan,
  type CartLine,
} from "@/lib/checkout";
import { makeOrderCode } from "@/data/ids";
import type { Coupon, Product } from "@/data/types";

const product: Product = {
  id: "test",
  name: "Test Product",
  brand: "Test",
  category: "Cat",
  short: "s",
  description: "d",
  features: [],
  plans: [
    { label: "1 Month", price: 200, old: 300 },
    { label: "1 Year", price: 1000 },
  ],
  images: [],
  inStock: true,
  popularity: 50,
  featured: false,
  deal: false,
  addedAt: "2026-01-01",
};

const coupon: Coupon = { id: "WELCOME10", code: "WELCOME10", type: "percent", value: 10, minOrder: 300, usedCount: 0, active: true };

describe("checkout rules", () => {
  it("accepts BD mobile numbers only", () => {
    expect(isValidBdPhone("01712345678")).toBe(true);
    expect(isValidBdPhone("+8801712345678")).toBe(true);
    expect(isValidBdPhone("0171234567")).toBe(false);
    expect(isValidBdPhone("01212345678")).toBe(false);
  });

  it("normalizes +88 and spacing", () => {
    expect(normalizeBdPhone("+880 1712-345-678")).toBe("01712345678");
    expect(normalizeBdPhone("1712345678")).toBe("01712345678");
  });

  it("WELCOME10 gives 10% off above min order", () => {
    expect(applyCoupon(coupon, 1000)).toMatchObject({ ok: true, discount: 100 });
    expect(applyCoupon(coupon, 100)).toMatchObject({ ok: false });
  });

  it("expired / limited / inactive coupons fail", () => {
    expect(applyCoupon({ ...coupon, active: false }, 1000)).toMatchObject({ ok: false });
    expect(applyCoupon({ ...coupon, usageLimit: 1, usedCount: 1 }, 1000)).toMatchObject({ ok: false });
    expect(applyCoupon({ ...coupon, expiresAt: "2020-01-01" }, 1000)).toMatchObject({ ok: false });
  });

  it("totals recompute from products, never from UI", () => {
    const lines: CartLine[] = [
      { productId: "test", plan: "1 Year", qty: 2 },
      { productId: "ghost", plan: "1 Year", qty: 5 }, // dropped
    ];
    const priced = priceLines(lines, [product]);
    expect(priced.length).toBe(1);
    const totals = computeTotals(priced, coupon);
    expect(totals.subtotal).toBe(2000);
    expect(totals.discount).toBe(200);
    expect(totals.total).toBe(1800);
  });

  it("qty is clamped to sane bounds", () => {
    const priced = priceLines([{ productId: "test", plan: "1 Month", qty: 9999 }], [product]);
    expect(priced[0]!.qty).toBe(99);
  });

  it("resolves plan by label with cheapest fallback", () => {
    expect(resolvePlan(product.plans, "1 Year")!.price).toBe(1000);
    expect(resolvePlan(product.plans, "nope")!.price).toBe(200);
    expect(resolvePlan([], "x")).toBeNull();
  });

  it("order code format", () => {
    expect(makeOrderCode()).toMatch(/^DS-\d{6}-[A-Z0-9]{4}$/);
  });

  it("discount chain: coupon → reseller → referral → points (F2/F9/F10)", () => {
    const priced = priceLines([{ productId: "test", plan: "1 Year", qty: 1 }], [product]); // 1000
    const c = computeCharges({ lines: priced, coupon, resellerPercent: 10, referralPercent: 10, pointsToRedeem: 50, pointValue: 1 });
    expect(c.couponDiscount).toBe(100);   // 10% of 1000
    expect(c.resellerDiscount).toBe(90);  // 10% of 900
    expect(c.referralDiscount).toBe(81);  // 10% of 810
    expect(c.pointsDiscount).toBe(50);    // 50 pts × ৳1
    expect(c.total).toBe(679);
  });

  it("flash sale window (F11)", () => {
    const future = new Date(Date.now() + 864e5).toISOString();
    const past = new Date(Date.now() - 864e5).toISOString();
    expect(activeSalePrice({ sale: { price: 150, startsAt: past, endsAt: future } })).toBe(150);
    expect(activeSalePrice({ sale: { price: 150, startsAt: past, endsAt: past } })).toBeNull();
  });

  it("luhn accepts the sandbox test card", () => {
    expect(luhnValid("4242424242424242")).toBe(true);
    expect(luhnValid("4242424242424241")).toBe(false);
  });
});
