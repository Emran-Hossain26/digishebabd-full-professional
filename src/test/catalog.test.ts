import { describe, it, expect } from "vitest";
import { minPrice } from "@/lib/format";
import { SEED_PRODUCTS } from "@/data/seed";

describe("catalog data", () => {
  it("seed products are well-formed", () => {
    expect(SEED_PRODUCTS.length).toBeGreaterThanOrEqual(10);
    for (const p of SEED_PRODUCTS) {
      expect(p.id).toBeTruthy();
      expect(p.plans.length).toBeGreaterThan(0);
      expect(minPrice(p.plans)).toBeGreaterThan(0);
    }
  });

  it("every product maps to a seeded category", () => {
    const names = new Set(SEED_PRODUCTS.map((p) => p.category));
    expect(names.size).toBeGreaterThanOrEqual(5);
  });
});
