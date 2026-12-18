// SupabaseAdapter - active when VITE_DATA_MODE=supabase and both VITE_SUPABASE_* values are set.
//
// Every collection lives in its own table named dsb_<snake_case_collection>, shaped
//   id text primary key, owner text, data jsonb, created_at, updated_at
// so adding a field never needs a migration. `owner` copies item.userId and is what the
// row-level-security policies check. Accounts are the exception: they live in dsb_profiles
// (linked to Supabase Auth, no password column). Run supabase/setup.sql first.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { CollectionName, Collections, SiteSettings } from "@/data/types";
import type { DataAdapter, DataBundle } from "@/data/adapters/types";
import { COLLECTION_NAMES, SCHEMA_VERSION } from "@/data/types";
import { getSupabase } from "@/data/supabase-client";

const snake = (s: string) => s.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
export const tableOf = (k: CollectionName) => (k === "users" ? "dsb_profiles" : `dsb_${snake(k)}`);

/** Customer-side writes that the policies rightly refuse (stock, coupon counters, key hand-over...). */
const SOFT_FAIL: CollectionName[] = ["keyPool", "products", "coupons", "ledger", "users", "outbox", "cartSnapshots", "stockAlerts", "activity", "downloads"];

type Row = Record<string, unknown>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toRow(k: CollectionName, item: any): Row {
  if (k === "users") {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, name, email, phone, role, blocked, createdAt, passHash, ...rest } = item;
    return { id, name, email, phone, role, blocked, created_at: createdAt, data: rest };
  }
  return { id: item.id, owner: item.userId ?? null, data: item };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromRow(k: CollectionName, row: Row): any {
  if (k === "users") {
    return {
      ...(row.data as object),
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      blocked: row.blocked,
      createdAt: row.created_at,
      passHash: "",
    };
  }
  return row.data;
}

export class SupabaseAdapter implements DataAdapter {
  readonly name = "supabase" as const;
  private sb!: SupabaseClient;
  private ready: Promise<void>;
  private external: (() => void) | null = null;

  constructor() {
    this.ready = getSupabase().then((c) => {
      this.sb = c;
    });
  }

  onExternalChange(cb: () => void): () => void {
    this.external = cb;
    const poll = window.setInterval(() => this.external?.(), 20_000);
    let debounce = 0;
    const ping = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => this.external?.(), 400);
    };
    let channel: ReturnType<SupabaseClient["channel"]> | null = null;
    let unsub: (() => void) | null = null;
    void this.ready.then(() => {
      channel = this.sb
        .channel("dsb-live")
        .on("postgres_changes", { event: "*", schema: "public", table: tableOf("chatMessages") }, ping)
        .on("postgres_changes", { event: "*", schema: "public", table: tableOf("chats") }, ping)
        .on("postgres_changes", { event: "*", schema: "public", table: tableOf("leads") }, ping)
        .on("postgres_changes", { event: "*", schema: "public", table: tableOf("orders") }, ping)
        .subscribe();
      // Reload when the signed-in user changes, so role-limited rows appear or disappear at once.
      const { data } = this.sb.auth.onAuthStateChange(() => ping());
      unsub = () => data.subscription.unsubscribe();
    });
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(debounce);
      if (channel) void this.sb.removeChannel(channel);
      unsub?.();
      this.external = null;
    };
  }

  async loadAll(): Promise<{ data: DataBundle; settings: SiteSettings | null }> {
    await this.ready;
    const data = {} as DataBundle;
    const results = await Promise.all(
      COLLECTION_NAMES.map(async (k) => {
        const { data: rows, error } = await this.sb.from(tableOf(k)).select("*");
        // Tables added later (downloads) may not exist yet on an older project: treat as empty instead of breaking the whole site.
        if (error && k === "downloads") return [k, []] as const;
        if (error) throw new Error(`Supabase load failed for "${k}": ${error.message}. Did you run supabase/setup.sql?`);
        return [k, (rows ?? []).map((r) => fromRow(k, r as Row))] as const;
      }),
    );
    for (const [k, rows] of results) (data as Record<string, unknown>)[k] = rows;
    let settings: SiteSettings | null = null;
    const { data: srow, error } = await this.sb.from("dsb_settings").select("data").eq("id", "singleton").maybeSingle();
    if (!error && srow) settings = srow.data as SiteSettings;
    return { data, settings };
  }

  async upsert<K extends CollectionName>(k: K, items: Collections[K][]) {
    if (items.length === 0) return;
    await this.ready;
    const table = tableOf(k);
    const rows = items.map((it) => toRow(k, it));
    let error: { code?: string; message: string } | null;
    if (k === "users") {
      // Accounts are created by Supabase Auth (a trigger adds the profile), so only updates are possible here.
      error = null;
      for (const row of rows) {
        const { id, ...rest } = row;
        const res = await this.sb.from(table).update(rest).eq("id", id as string);
        if (res.error) {
          error = res.error;
          break;
        }
      }
    } else {
      // Insert first so visitors only need INSERT rights; fall back to upsert for edits by permitted roles.
      ({ error } = await this.sb.from(table).insert(rows));
      if (error && (error.code === "23505" || error.code === "42501")) ({ error } = await this.sb.from(table).upsert(rows));
    }
    if (error) {
      if (SOFT_FAIL.includes(k) && (error.code === "42501" || /row-level security/i.test(error.message))) {
        console.warn(`[supabase] ${k}: write skipped (not permitted for this account)`);
        return;
      }
      throw new Error(`Supabase save failed for "${k}": ${error.message}`);
    }
  }

  async remove<K extends CollectionName>(k: K, ids: string[]) {
    if (ids.length === 0) return;
    await this.ready;
    const { error } = await this.sb.from(tableOf(k)).delete().in("id", ids);
    if (error && !(SOFT_FAIL.includes(k) && error.code === "42501")) throw new Error(`Supabase delete failed for "${k}": ${error.message}`);
  }

  async saveSettings(s: SiteSettings) {
    await this.ready;
    const { error } = await this.sb.from("dsb_settings").upsert({ id: "singleton", schema_version: SCHEMA_VERSION, data: s });
    if (error) throw new Error(`Supabase settings save failed: ${error.message}`);
  }

  async clearAll() {
    await this.ready;
    for (const k of COLLECTION_NAMES) {
      if (k === "users") continue; // never wipe accounts from the browser
      const { error } = await this.sb.from(tableOf(k)).delete().neq("id", "__none__");
      if (error) throw new Error(`Supabase clear failed for "${k}": ${error.message}`);
    }
  }
}
