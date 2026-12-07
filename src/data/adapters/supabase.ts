// SupabaseAdapter — activates when VITE_DATA_MODE=supabase and the two
// VITE_SUPABASE_* keys are set in .env. Maps collections to tables using
// camelCase ↔ snake_case conversion; nested objects (plans, items, customer…)
// are stored as jsonb columns. Run supabase/schema.sql in your Supabase SQL
// Editor first (see docs/04-ADMIN-GUIDE-AND-HANDOVER.md).

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CollectionName, Collections, SiteSettings } from "@/data/types";
import type { DataAdapter, DataBundle } from "@/data/adapters/types";
import { SCHEMA_VERSION } from "@/data/types";

const COLLECTIONS: CollectionName[] = [
  "products", "categories", "orders", "users", "coupons", "reviews",
  "testimonials", "faqs", "posts", "pages", "messages", "subscribers", "activity",
  "keyPool", "tickets", "ledger", "expenses", "outbox", "stockAlerts", "cartSnapshots", "comments", "software", "leads",
];

const SETTINGS_TABLE = "site_settings";

/** Columns stored as jsonb (camelCase names per collection). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const JSON_COLS: Record<string, string[]> = {
  products: ["plans", "features", "images"],
  orders: ["items", "customer", "payment"],
  posts: ["tags"],
  software: ["name", "category", "tagline", "summary", "problem", "marketValue", "modules", "benefits", "audience", "techStack", "faqs", "plans"],
  settings: ["socials", "announcement", "hero", "theme", "sections", "deals", "payments", "integrations", "seo", "rolePermissions", "showcase", "currency", "reseller", "referral", "loyalty", "wallet", "renewal", "notifyMe", "abandonedCart", "blogComments", "dailySummary", "autoBackup"],
};

const camelToSnake = (s: string) => s.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
const snakeToCamel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toRow(item: any, jsonCols: string[]): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(item)) {
    if (value === undefined) continue;
    row[camelToSnake(key)] = jsonCols.includes(key) ? JSON.stringify(value) : value;
  }
  return row;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromRow(row: Record<string, unknown>, jsonCols: string[]): any {
  const item: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const camel = snakeToCamel(key);
    if (jsonCols.includes(camel) && typeof value === "string") {
      try {
        item[camel] = JSON.parse(value);
      } catch {
        item[camel] = value;
      }
    } else {
      item[camel] = value;
    }
  }
  return item;
}

export class SupabaseAdapter implements DataAdapter {
  readonly name = "supabase" as const;
  private sb: SupabaseClient;
  private external: (() => void) | null = null;

  constructor(url: string, anonKey: string) {
    this.sb = createClient(url, anonKey);
  }

  onExternalChange(cb: () => void): () => void {
    // Lightweight realtime: poll for the newest activity timestamp via a
    // channel-less subscription would need exact config; a simple interval
    // reload (cheap at this data scale) keeps the UI live.
    this.external = cb;
    const t = window.setInterval(() => this.external?.(), 15_000);
    return () => {
      window.clearInterval(t);
      this.external = null;
    };
  }

  async loadAll(): Promise<{ data: DataBundle; settings: SiteSettings | null }> {
    const data = {} as DataBundle;
    for (const k of COLLECTIONS) {
      const jsonCols = JSON_COLS[k] ?? [];
      const { result, error } = await this.select(k);
      if (error) throw new Error(`Supabase load failed for "${k}": ${error.message}`);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (data as any)[k] = result.map((r) => fromRow(r, jsonCols));
    }
    let settings: SiteSettings | null = null;
    {
      const { result, error } = await this.select(SETTINGS_TABLE as CollectionName);
      if (!error && result[0]) settings = fromRow(result[0], JSON_COLS.settings!) as SiteSettings;
    }
    return { data, settings };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async select(table: string): Promise<{ result: any[]; error: { message: string } | null }> {
    const { data, error } = await this.sb.from(table).select("*");
    return { result: data ?? [], error: error ? { message: error.message } : null };
  }

  async upsert<K extends CollectionName>(k: K, items: Collections[K][]) {
    if (items.length === 0) return;
    const jsonCols = JSON_COLS[k] ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = items.map((it) => toRow(it, jsonCols) as any);
    const { error } = await this.sb.from(k).upsert(rows);
    if (error) throw new Error(`Supabase upsert failed for "${k}": ${error.message}`);
  }

  async remove<K extends CollectionName>(k: K, ids: string[]) {
    if (ids.length === 0) return;
    const { error } = await this.sb.from(k).delete().in("id", ids);
    if (error) throw new Error(`Supabase delete failed for "${k}": ${error.message}`);
  }

  async saveSettings(s: SiteSettings) {
    const row = { id: "singleton", schema_version: SCHEMA_VERSION, ...toRow(s, JSON_COLS.settings!) };
    const { error } = await this.sb.from(SETTINGS_TABLE).upsert(row);
    if (error) throw new Error(`Supabase settings save failed: ${error.message}`);
  }

  async clearAll() {
    for (const k of COLLECTIONS) {
      const { error } = await this.sb.from(k).delete().neq("id", "__none__");
      if (error) throw new Error(`Supabase clear failed for "${k}": ${error.message}`);
    }
  }
}
