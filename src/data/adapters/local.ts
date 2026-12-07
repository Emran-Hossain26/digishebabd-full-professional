// LocalAdapter — persists every collection in browser localStorage.
// Cross-tab sync: BroadcastChannel + 'storage' events so an order placed in
// another tab instantly appears in the admin dashboard ("live" admin).

import type { CollectionName, Collections, SiteSettings } from "@/data/types";
import type { DataAdapter, DataBundle, DbDump } from "@/data/adapters/types";
import { SCHEMA_VERSION } from "@/data/types";

const PREFIX = `dsb:v${SCHEMA_VERSION}:`;
const SETTINGS_KEY = `dsb:v${SCHEMA_VERSION}:settings`;
const CHANNEL = "dsb-sync";

const COLLECTIONS: CollectionName[] = [
  "products", "categories", "orders", "users", "coupons", "reviews",
  "testimonials", "faqs", "posts", "pages", "messages", "subscribers", "activity",
  "keyPool", "tickets", "ledger", "expenses", "outbox", "stockAlerts", "cartSnapshots", "comments", "software", "leads",
];

export class LocalAdapter implements DataAdapter {
  readonly name = "local" as const;
  private ch: BroadcastChannel | null = null;
  private external: (() => void) | null = null;
  private writing = false;

  private notifyExternal() {
    if (!this.writing) this.external?.();
  }

  onExternalChange(cb: () => void): () => void {
    this.external = cb;
    try {
      this.ch = new BroadcastChannel(CHANNEL);
      this.ch.onmessage = () => this.external?.();
    } catch {
      this.ch = null;
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key.startsWith("dsb:")) this.external?.();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      this.ch?.close();
      this.ch = null;
      this.external = null;
    };
  }

  private read<K extends CollectionName>(k: K): Collections[K][] {
    try {
      const raw = localStorage.getItem(PREFIX + k);
      return raw ? (JSON.parse(raw) as Collections[K][]) : [];
    } catch {
      return [];
    }
  }

  private write<K extends CollectionName>(k: K, items: Collections[K][]) {
    this.writing = true;
    try {
      localStorage.setItem(PREFIX + k, JSON.stringify(items));
      this.ch?.postMessage({ k });
    } finally {
      this.writing = false;
    }
  }

  async loadAll(): Promise<{ data: DataBundle; settings: SiteSettings | null }> {
    const data = {} as DataBundle;
    for (const k of COLLECTIONS) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (data as any)[k] = this.read(k);
    }
    let settings: SiteSettings | null = null;
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      settings = raw ? (JSON.parse(raw) as SiteSettings) : null;
    } catch {
      settings = null;
    }
    return { data, settings };
  }

  async upsert<K extends CollectionName>(k: K, items: Collections[K][]) {
    if (items.length === 0) return;
    const byId = new Map(this.read(k).map((it) => [(it as { id: string }).id, it]));
    for (const it of items) byId.set((it as { id: string }).id, it);
    this.write(k, [...byId.values()]);
  }

  async remove<K extends CollectionName>(k: K, ids: string[]) {
    if (ids.length === 0) return;
    const set = new Set(ids);
    this.write(
      k,
      this.read(k).filter((it) => !set.has((it as { id: string }).id)),
    );
  }

  async saveSettings(s: SiteSettings) {
    this.writing = true;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
      this.ch?.postMessage({ k: "settings" });
    } finally {
      this.writing = false;
    }
  }

  async clearAll() {
    this.writing = true;
    try {
      for (const k of COLLECTIONS) localStorage.removeItem(PREFIX + k);
      localStorage.removeItem(SETTINGS_KEY);
      this.ch?.postMessage({ k: "cleared" });
    } finally {
      this.writing = false;
    }
  }

  /** Used by DataStore.exportAll (no I/O needed — data is in localStorage). */
  static dumpFromStorage(settings: SiteSettings, data: DataBundle): DbDump {
    return { app: "digisheba-bd", schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data, settings };
  }
}
