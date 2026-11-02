// Key pool helpers (F1) — auto-delivery: assign available pool keys to a
// paid order's items, decrement product stock, and keep everything consistent.

import { db } from "@/data/store";
import type { Order, OrderItem } from "@/data/types";
import { uid } from "@/data/ids";

export function availableKeys(productId: string): number {
  return db.list("keyPool").filter((k) => k.productId === productId && k.status === "available").length;
}

/** Effective purchasable stock for display: pool-based, counted, or unlimited. */
export function effectiveStock(productId: string): { unlimited: boolean; count: number; inStock: boolean } {
  const p = db.get("products", productId);
  if (!p) return { unlimited: false, count: 0, inStock: false };
  if (p.autoStock) {
    const count = availableKeys(productId);
    return { unlimited: false, count, inStock: count > 0 };
  }
  if (p.stock === undefined || p.stock === null) return { unlimited: true, count: Infinity, inStock: p.inStock };
  return { unlimited: false, count: p.stock, inStock: p.inStock && p.stock > 0 };
}

/** Import pasted keys (one per line) into a product's pool. */
export async function importKeys(productId: string, text: string): Promise<number> {
  const keys = text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  if (keys.length === 0) return 0;
  const items = keys.map((key) => ({
    id: uid("key"),
    productId,
    key,
    status: "available" as const,
    createdAt: new Date().toISOString(),
  }));
  await db.putMany("keyPool", items);
  return items.length;
}

/** Assign available pool keys to an order's items (F1 auto-delivery). */
export async function assignKeysFromPool(order: Order): Promise<Order> {
  const items: OrderItem[] = structuredClone(order.items);
  const soldIds: string[] = [];
  for (const item of items) {
    if (item.deliveryKey) continue;
    const pool = db
      .list("keyPool")
      .filter((k) => k.productId === item.productId && k.status === "available")
      .slice(0, item.qty);
    if (pool.length === 0) continue;
    const keys = pool.map((k) => k.key).join(" | ");
    item.deliveryKey = keys;
    for (const k of pool) soldIds.push(k.id);
  }
  if (soldIds.length === 0) return order;
  // mark pool items sold
  const now = new Date().toISOString();
  for (const id of soldIds) {
    await db.patch("keyPool", id, { status: "sold", orderId: order.id, soldAt: now });
  }
  const patched = { ...order, items, updatedAt: now };
  await db.put("orders", patched);
  return patched;
}

/** Decrement counted stock on payment confirmation (F16). */
export async function decrementStock(order: Order): Promise<void> {
  for (const item of order.items) {
    const p = db.get("products", item.productId);
    if (!p || p.stock === undefined || p.stock === null) continue;
    const next = Math.max(0, p.stock - item.qty);
    await db.patch("products", p.id, { stock: next, inStock: next > 0 });
  }
}

/** Restore stock when an order is cancelled. */
export async function restoreStock(order: Order): Promise<void> {
  for (const item of order.items) {
    const p = db.get("products", item.productId);
    if (!p || p.stock === undefined || p.stock === null) continue;
    const next = p.stock + item.qty;
    await db.patch("products", p.id, { stock: next, inStock: true });
  }
}

/** Return sold pool keys to available (cancel flow, F1). */
export async function releaseKeys(order: Order): Promise<void> {
  const sold = db.list("keyPool").filter((k) => k.orderId === order.id && k.status === "sold");
  for (const k of sold) {
    await db.patch("keyPool", k.id, { status: "available", orderId: undefined, soldAt: undefined });
  }
}
