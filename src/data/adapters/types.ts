// DataAdapter — the persistence contract. Two implementations:
//   • LocalAdapter   (src/data/adapters/local.ts)    → localStorage, active by default
//   • SupabaseAdapter(src/data/adapters/supabase.ts) → your own Supabase project
// Switching is done with VITE_DATA_MODE in .env — no app code changes.

import type { CollectionName, Collections, DbDump, SiteSettings } from "@/data/types";

export type DataBundle = { [K in CollectionName]: Collections[K][] };

export interface DataAdapter {
  readonly name: "local" | "supabase";
  loadAll(): Promise<{ data: DataBundle; settings: SiteSettings | null }>;
  upsert<K extends CollectionName>(k: K, items: Collections[K][]): Promise<void>;
  remove<K extends CollectionName>(k: K, ids: string[]): Promise<void>;
  saveSettings(s: SiteSettings): Promise<void>;
  clearAll(): Promise<void>;
  /** Called once; the callback fires when data changed outside this tab. */
  onExternalChange(cb: () => void): () => void;
}

export type { DbDump };
