// One shared Supabase client for the data adapter, sign-in and file storage.
// The library is loaded on demand so visitors in local mode never download it.

import type { SupabaseClient } from "@supabase/supabase-js";
import defaults from "./cloud-defaults.json";

// Built-in defaults: this project's public Supabase URL and publishable key (safe to ship in the
// browser; row-level security does the protecting). Env vars still win, so another project can override.
// Production builds use Supabase unless VITE_DATA_MODE=local; dev and tests stay local unless told otherwise.
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || defaults.url;
export const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || defaults.publishableKey;
const MODE = (import.meta.env.VITE_DATA_MODE as string | undefined) ?? (import.meta.env.PROD ? "supabase" : "local");

/** True when the build is configured to keep its data in Supabase. */
export const CLOUD_MODE = MODE === "supabase" && !!SUPABASE_URL && !!SUPABASE_KEY;

let client: Promise<SupabaseClient> | null = null;

export function getSupabase(): Promise<SupabaseClient> {
  if (!CLOUD_MODE) return Promise.reject(new Error("Cloud mode is not enabled"));
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(SUPABASE_URL!, SUPABASE_KEY!, { auth: { persistSession: true, autoRefreshToken: true } }),
  );
  return client;
}
