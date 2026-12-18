// DataStore — the single source of truth for the whole app.
// Holds an in-memory cache of every collection + site settings, persists
// through the active DataAdapter (localStorage or Supabase), and notifies
// React subscribers on every change — including changes made in OTHER tabs
// (that's what makes the admin dashboard "live").

import { useSyncExternalStore } from "react";
import type {
  ActivityLog,
  CollectionName,
  Collections,
  DbDump,
  SiteSettings,
} from "@/data/types";
import { COLLECTION_NAMES, OPTIONAL_COLLECTIONS, SCHEMA_VERSION } from "@/data/types";
import type { DataAdapter, DataBundle } from "@/data/adapters/types";
import { LocalAdapter } from "@/data/adapters/local";
import {
  DEFAULT_SETTINGS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_COMMENTS,
  SEED_EXPENSES,
  SEED_FAQS,
  SEED_KEY_POOL,
  SEED_PAGES,
  SEED_POSTS,
  SEED_PRODUCTS,
  SEED_TESTIMONIALS,
  SEED_TICKETS,
  SEED_USERS,
  buildSeedOrders,
} from "@/data/seed";
import { SEED_SOFTWARE } from "@/data/software-seed";
import { SEED_SERVICES } from "@/data/services-seed";
import { hashPassword } from "@/lib/crypto";
import { CLOUD_MODE, SUPABASE_KEY, SUPABASE_URL, getSupabase } from "@/data/supabase-client";

const COLLECTIONS = COLLECTION_NAMES;

/** Collections that hold real customer data, never seeded with demo rows in cloud mode. */
const CLOUD_NO_SEED: CollectionName[] = ["users", "orders", "keyPool", "tickets", "ledger", "outbox", "cartSnapshots", "comments", "reviews"];

const ACTIVITY_CAP = 400;

/** Deep-merge stored settings over defaults so newly added fields never break old saves. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mergeSettings(stored: any | null | undefined): SiteSettings {
  if (!stored || typeof stored !== "object") return structuredClone(DEFAULT_SETTINGS);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const merge = (base: any, over: any): any => {
    if (Array.isArray(base) || base === null || typeof base !== "object") return over ?? base;
    const out: Record<string, unknown> = { ...base };
    for (const k of Object.keys(base)) {
      if (k in (over ?? {})) out[k] = merge(base[k], over[k]);
    }
    for (const k of Object.keys(over ?? {})) {
      if (!(k in out)) out[k] = over[k];
    }
    return out;
  };
  return merge(structuredClone(DEFAULT_SETTINGS), stored) as SiteSettings;
}

/** Balances and points are client-side numbers, so they are switched off when the data lives in the cloud. */
function applyCloudLimits(s: SiteSettings): SiteSettings {
  return {
    ...s,
    wallet: { ...s.wallet, enabled: false },
    loyalty: { ...s.loyalty, enabled: false },
    referral: { ...s.referral, enabled: false },
  };
}

class DataStore {
  readonly mode: "local" | "supabase";
  private adapter!: DataAdapter;
  private supabaseCfg: { url: string; key: string } | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private cache = new Map<CollectionName, any[]>();
  private settingsCache: SiteSettings = structuredClone(DEFAULT_SETTINGS);
  private listeners = new Set<() => void>();
  private bootPromise: Promise<void>;
  /** Cloud mode: the services table is still empty, so visitors see the built-in defaults until an admin saves them. */
  private servicesFallback = false;

  constructor() {
    if (CLOUD_MODE) {
      // Loaded on demand in boot(): the Supabase client is large and most visitors never need it here.
      this.supabaseCfg = { url: SUPABASE_URL!, key: SUPABASE_KEY! };
      this.mode = "supabase";
    } else {
      this.adapter = new LocalAdapter();
      this.mode = "local";
    }
    this.bootPromise = this.boot();
  }

  get ready(): Promise<void> {
    return this.bootPromise;
  }

  private async boot(): Promise<void> {
    if (this.supabaseCfg) {
      const { SupabaseAdapter } = await import("@/data/adapters/supabase");
      this.adapter = new SupabaseAdapter();
    }
    const { data, settings } = await this.adapter.loadAll();
    const isEmpty = COLLECTIONS.every((k) => (data[k] ?? []).length === 0);
    if (this.mode === "supabase") {
      // Cloud mode never seeds on its own: a super admin loads starter data once from Admin → Settings.
      this.fillCaches(data);
      if ((data.services ?? []).length === 0) {
        this.cache.set("services", [...SEED_SERVICES]);
        this.servicesFallback = true;
      }
      this.settingsCache = applyCloudLimits(mergeSettings(settings));
    } else if (isEmpty) {
      await this.seedInto();
      const fresh = await this.adapter.loadAll();
      this.fillCaches(fresh.data);
      this.settingsCache = mergeSettings(fresh.settings);
    } else {
      this.fillCaches(data);
      this.settingsCache = mergeSettings(settings);
      await this.ensureSoftwareSeed();
      await this.ensureServicesSeed();
    }
    this.adapter.onExternalChange(() => void this.reloadExternal());
    this.notify();
  }

  /** Existing installs get the software catalogue the first time it is missing. */
  private async ensureSoftwareSeed(): Promise<void> {
    if ((this.cache.get("software") ?? []).length > 0) return;
    await this.adapter.upsert("software", SEED_SOFTWARE);
    this.cache.set("software", [...SEED_SOFTWARE]);
  }

  /** Existing installs get the services catalogue the first time it is missing (local mode and first cloud load). */
  private async ensureServicesSeed(): Promise<void> {
    if ((this.cache.get("services") ?? []).length > 0) return;
    if (this.mode === "supabase") return; // cloud: a super admin loads it once from Admin -> Settings
    await this.adapter.upsert("services", SEED_SERVICES);
    this.cache.set("services", [...SEED_SERVICES]);
  }

  /** True while visitors are shown the built-in services because none are saved in the cloud yet. */
  isServicesFallback(): boolean {
    return this.servicesFallback;
  }

  /** Saves the built-in services to the cloud (admin only; row-level security enforces it). */
  async persistDefaultServices(): Promise<void> {
    await this.adapter.upsert("services", SEED_SERVICES);
    this.servicesFallback = false;
  }

  private fillCaches(data: DataBundle) {
    for (const k of COLLECTIONS) this.cache.set(k, data[k] ?? []);
  }

  private async seedInto(): Promise<void> {
    const users = await Promise.all(
      SEED_USERS.map(async (u) =>
        u.passHash.startsWith("seed:") ? { ...u, passHash: await hashPassword(u.passHash.slice(5)) } : u,
      ),
    );
    await this.adapter.upsert("products", SEED_PRODUCTS);
    await this.adapter.upsert("categories", SEED_CATEGORIES);
    await this.adapter.upsert("users", users);
    await this.adapter.upsert("coupons", SEED_COUPONS);
    await this.adapter.upsert("reviews", []);
    await this.adapter.upsert("testimonials", SEED_TESTIMONIALS);
    await this.adapter.upsert("faqs", SEED_FAQS);
    await this.adapter.upsert("posts", SEED_POSTS);
    await this.adapter.upsert("pages", SEED_PAGES);
    await this.adapter.upsert("orders", buildSeedOrders());
    await this.adapter.upsert("messages", []);
    await this.adapter.upsert("subscribers", []);
    await this.adapter.upsert("activity", []);
    await this.adapter.upsert("keyPool", SEED_KEY_POOL);
    await this.adapter.upsert("tickets", SEED_TICKETS);
    await this.adapter.upsert("ledger", []);
    await this.adapter.upsert("expenses", SEED_EXPENSES);
    await this.adapter.upsert("outbox", []);
    await this.adapter.upsert("stockAlerts", []);
    await this.adapter.upsert("cartSnapshots", []);
    await this.adapter.upsert("comments", SEED_COMMENTS);
    await this.adapter.upsert("software", SEED_SOFTWARE);
    await this.adapter.upsert("services", SEED_SERVICES);
    await this.adapter.upsert("leads", []);
    await this.adapter.upsert("chats", []);
    await this.adapter.upsert("chatMessages", []);
    await this.adapter.upsert("downloads", []);
    await this.adapter.saveSettings(structuredClone(DEFAULT_SETTINGS));
  }

  /**
   * Cloud mode only: a super admin loads the starter catalogue (products, software, FAQs, pages…)
   * once. Demo accounts, orders, keys and tickets are deliberately left out.
   */
  async seedStarterData(): Promise<void> {
    if (this.mode !== "supabase") throw new Error("Starter data is only needed in cloud mode");
    const rows: [CollectionName, unknown[]][] = [
      ["products", SEED_PRODUCTS], ["categories", SEED_CATEGORIES], ["coupons", SEED_COUPONS],
      ["testimonials", SEED_TESTIMONIALS], ["faqs", SEED_FAQS], ["posts", SEED_POSTS],
      ["pages", SEED_PAGES], ["expenses", []], ["software", SEED_SOFTWARE], ["services", SEED_SERVICES],
    ];
    for (const [k, items] of rows) {
      if (CLOUD_NO_SEED.includes(k) || items.length === 0) continue;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await this.adapter.upsert(k, items as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.cache.set(k, items as any[]);
    }
    await this.adapter.saveSettings(structuredClone(DEFAULT_SETTINGS));
    this.settingsCache = applyCloudLimits(structuredClone(DEFAULT_SETTINGS));
    this.notify();
  }

  /**
   * Find an order by its public code. In cloud mode a guest must also give the phone number used at
   * checkout, and the lookup runs in the database (guests cannot read the orders table).
   */
  async trackOrder(code: string, phone: string): Promise<Collections["orders"] | null> {
    const c = code.trim().toUpperCase();
    const own = this.list("orders").find((o) => o.code.toUpperCase() === c);
    if (own || this.mode !== "supabase") return own ?? null;
    const sb = await getSupabase();
    const { data, error } = await sb.rpc("dsb_track_order", { p_code: c, p_phone: phone });
    if (error) throw new Error(error.message);
    return (data as Collections["orders"] | null) ?? null;
  }

  /** Re-read everything from the adapter (used after sign-in/out in cloud mode). */
  refresh(): Promise<void> {
    return this.reloadExternal();
  }

  private reloading = false;
  private async reloadExternal(): Promise<void> {
    if (this.reloading) return;
    this.reloading = true;
    try {
      const { data, settings } = await this.adapter.loadAll();
      let changed = this.settingsCache !== settings;
      for (const k of COLLECTIONS) {
        const incoming = data[k] ?? [];
        if (k === "services" && this.servicesFallback) {
          if (incoming.length === 0) continue;
          this.servicesFallback = false;
        }
        if (JSON.stringify(incoming) !== JSON.stringify(this.cache.get(k) ?? [])) {
          this.cache.set(k, incoming);
          changed = true;
        }
      }
      const merged = this.mode === "supabase" ? applyCloudLimits(mergeSettings(settings)) : mergeSettings(settings);
      if (JSON.stringify(merged) !== JSON.stringify(this.settingsCache)) {
        this.settingsCache = merged;
        changed = true;
      }
      if (changed) this.notify();
    } catch (err) {
      console.error("[DataStore] external reload failed", err);
    } finally {
      this.reloading = false;
    }
  }

  // ── React glue ───────────────────────────────────────────────────────────

  subscribe = (cb: () => void): (() => void) => {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  };

  private notify() {
    for (const l of this.listeners) l();
  }

  // ── Reads ────────────────────────────────────────────────────────────────

  list<K extends CollectionName>(k: K): Collections[K][] {
    return (this.cache.get(k) ?? []) as Collections[K][];
  }

  get<K extends CollectionName>(k: K, id: string): Collections[K] | undefined {
    return this.list(k).find((it) => (it as { id: string }).id === id);
  }

  getSettings(): SiteSettings {
    return this.settingsCache;
  }

  // ── Writes ───────────────────────────────────────────────────────────────

  /**
   * Adds starter software and blog posts that are not in the database yet (matched by id / slug).
   * Never overwrites or removes anything, so admin edits stay safe. Returns what was added.
   */
  async addMissingStarter(): Promise<string[]> {
    const added: string[] = [];
    const haveSw = new Set(this.list("software").map((x) => x.id));
    for (const sw of SEED_SOFTWARE) {
      if (haveSw.has(sw.id)) continue;
      await this.put("software", sw);
      added.push(`Software: ${sw.name.en}`);
    }
    const haveSlugs = new Set(this.list("posts").map((x) => x.slug));
    for (const p of SEED_POSTS) {
      if (haveSlugs.has(p.slug)) continue;
      await this.put("posts", p);
      added.push(`Blog: ${p.title}`);
    }
    return added;
  }

  async put<K extends CollectionName>(k: K, item: Collections[K]): Promise<void> {
    const arr = [...this.list(k)];
    const idx = arr.findIndex((it) => (it as { id: string }).id === (item as { id: string }).id);
    if (idx >= 0) arr[idx] = item;
    else arr.push(item);
    this.cache.set(k, arr);
    this.notify();
    await this.adapter.upsert(k, [item]);
  }

  async putMany<K extends CollectionName>(k: K, items: Collections[K][]): Promise<void> {
    if (items.length === 0) return;
    const byId = new Map(this.list(k).map((it) => [(it as { id: string }).id, it]));
    for (const it of items) byId.set((it as { id: string }).id, it);
    this.cache.set(k, [...byId.values()]);
    this.notify();
    await this.adapter.upsert(k, items);
  }

  async patch<K extends CollectionName>(
    k: K,
    id: string,
    partial: Partial<Collections[K]>,
  ): Promise<Collections[K] | undefined> {
    const existing = this.get(k, id);
    if (!existing) return undefined;
    const merged = { ...existing, ...partial };
    await this.put(k, merged);
    return merged;
  }

  async remove<K extends CollectionName>(k: K, id: string): Promise<void> {
    const arr = this.list(k).filter((it) => (it as { id: string }).id !== id);
    this.cache.set(k, arr);
    this.notify();
    await this.adapter.remove(k, [id]);
  }

  async removeMany<K extends CollectionName>(k: K, ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const set = new Set(ids);
    const arr = this.list(k).filter((it) => !set.has((it as { id: string }).id));
    this.cache.set(k, arr);
    this.notify();
    await this.adapter.remove(k, ids);
  }

  async putSettings(s: SiteSettings): Promise<void> {
    const saved = { ...s, updatedAt: new Date().toISOString() };
    this.settingsCache = this.mode === "supabase" ? applyCloudLimits(saved) : saved;
    this.notify();
    await this.adapter.saveSettings(saved);
  }

  async logActivity(actor: string, action: string, detail?: string): Promise<void> {
    const entry: ActivityLog = {
      id: `act_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
      actor,
      action,
      detail,
    };
    const arr = [entry, ...this.list("activity")];
    if (arr.length > ACTIVITY_CAP) {
      const overflow = arr.slice(ACTIVITY_CAP).map((a) => a.id);
      this.cache.set("activity", arr.slice(0, ACTIVITY_CAP));
      this.notify();
      await this.adapter.remove("activity", overflow);
    } else {
      this.cache.set("activity", arr);
      this.notify();
    }
    await this.adapter.upsert("activity", [entry]);
  }

  // ── Backup / restore ─────────────────────────────────────────────────────

  exportAll(): DbDump {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = {} as any;
    for (const k of COLLECTIONS) data[k] = this.list(k);
    return {
      app: "digisheba-bd",
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: data as DbDump["data"],
      settings: this.settingsCache,
    };
  }

  async importAll(dump: DbDump): Promise<void> {
    if (dump.app !== "digisheba-bd") throw new Error("This file is not a DigiSheba BD backup");
    for (const k of COLLECTIONS) {
      if (OPTIONAL_COLLECTIONS.includes(k)) continue;
      if (!Array.isArray(dump.data?.[k])) throw new Error(`Backup is missing the "${k}" collection`);
    }
    await this.adapter.clearAll();
    for (const k of COLLECTIONS) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rows = (Array.isArray(dump.data?.[k]) ? dump.data[k] : []) as any[];
      this.cache.set(k, rows);
      await this.adapter.upsert(k, rows);
    }
    this.settingsCache = mergeSettings(dump.settings);
    await this.adapter.saveSettings(this.settingsCache);
    this.notify();
  }

  async resetToSeed(): Promise<void> {
    await this.adapter.clearAll();
    await this.seedInto();
    const fresh = await this.adapter.loadAll();
    this.fillCaches(fresh.data);
    this.settingsCache = mergeSettings(fresh.settings);
    this.notify();
  }

  /** Wipe ALL app data for this schema version (used before import / tests). */
  async wipe(): Promise<void> {
    await this.adapter.clearAll();
    for (const k of COLLECTIONS) this.cache.set(k, []);
    this.settingsCache = structuredClone(DEFAULT_SETTINGS);
    this.notify();
  }
}

export const db = new DataStore();

// ─── React hooks ─────────────────────────────────────────────────────────────

export function useData<K extends CollectionName>(k: K): Collections[K][] {
  return useSyncExternalStore(db.subscribe, () => db.list(k), () => db.list(k));
}

export function useSettings(): SiteSettings {
  return useSyncExternalStore(db.subscribe, () => db.getSettings(), () => db.getSettings());
}
