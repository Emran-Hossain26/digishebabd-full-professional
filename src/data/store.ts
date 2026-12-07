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
import { SCHEMA_VERSION } from "@/data/types";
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
import { hashPassword } from "@/lib/crypto";

/** Collections added after the first release; missing in older backups is fine. */
const OPTIONAL_COLLECTIONS: CollectionName[] = ["software", "leads"];

const COLLECTIONS: CollectionName[] = [
  "products", "categories", "orders", "users", "coupons", "reviews",
  "testimonials", "faqs", "posts", "pages", "messages", "subscribers", "activity",
  "keyPool", "tickets", "ledger", "expenses", "outbox", "stockAlerts", "cartSnapshots", "comments", "software", "leads",
];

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

class DataStore {
  readonly mode: "local" | "supabase";
  private adapter!: DataAdapter;
  private supabaseCfg: { url: string; key: string } | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private cache = new Map<CollectionName, any[]>();
  private settingsCache: SiteSettings = structuredClone(DEFAULT_SETTINGS);
  private listeners = new Set<() => void>();
  private bootPromise: Promise<void>;

  constructor() {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
    const wantsSupabase = import.meta.env.VITE_DATA_MODE === "supabase";
    if (wantsSupabase && url && key) {
      // Loaded on demand in boot(): the Supabase client is large and most visitors never need it here.
      this.supabaseCfg = { url, key };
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
      this.adapter = new SupabaseAdapter(this.supabaseCfg.url, this.supabaseCfg.key);
    }
    const { data, settings } = await this.adapter.loadAll();
    const isEmpty = COLLECTIONS.every((k) => (data[k] ?? []).length === 0);
    if (isEmpty) {
      await this.seedInto();
      const fresh = await this.adapter.loadAll();
      this.fillCaches(fresh.data);
      this.settingsCache = mergeSettings(fresh.settings);
    } else {
      this.fillCaches(data);
      this.settingsCache = mergeSettings(settings);
      await this.ensureSoftwareSeed();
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
    await this.adapter.upsert("leads", []);
    await this.adapter.saveSettings(structuredClone(DEFAULT_SETTINGS));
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
        if (JSON.stringify(incoming) !== JSON.stringify(this.cache.get(k) ?? [])) {
          this.cache.set(k, incoming);
          changed = true;
        }
      }
      const merged = mergeSettings(settings);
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
    this.settingsCache = { ...s, updatedAt: new Date().toISOString() };
    this.notify();
    await this.adapter.saveSettings(this.settingsCache);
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
