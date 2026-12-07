// One shared Supabase client for the data adapter, sign-in and file storage.
// The library is loaded on demand so visitors in local mode never download it.

import type { SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True when the build is configured to keep its data in Supabase. */
export const CLOUD_MODE = import.meta.env.VITE_DATA_MODE === "supabase" && !!SUPABASE_URL && !!SUPABASE_KEY;

let client: Promise<SupabaseClient> | null = null;

export function getSupabase(): Promise<SupabaseClient> {
  if (!CLOUD_MODE) return Promise.reject(new Error("Cloud mode is not enabled"));
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(SUPABASE_URL!, SUPABASE_KEY!, { auth: { persistSession: true, autoRefreshToken: true } }),
  );
  return client;
}
