// Uploaded demo files (a single self-contained mockup.html per software).
// Cloud mode keeps them in the dsb_demo_files table; local mode keeps them in this browser.
// They are never part of the main data load, so a big file never slows the site down.

import { CLOUD_MODE, getSupabase } from "@/data/supabase-client";

export const MAX_DEMO_BYTES = 3 * 1024 * 1024;

export type DemoMeta = { id: string; name: string; size: number; updatedAt: string };
type Stored = { name: string; html: string; updatedAt: string };

const KEY = (id: string) => `dsb:demo:${id}`;

export async function getDemoHtml(id: string): Promise<string | null> {
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    const { data, error } = await sb.from("dsb_demo_files").select("html").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data?.html ?? null;
  }
  const raw = localStorage.getItem(KEY(id));
  return raw ? (JSON.parse(raw) as Stored).html : null;
}

export async function listDemoMeta(): Promise<DemoMeta[]> {
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    const { data, error } = await sb.from("dsb_demo_files").select("id,name,size,updated_at");
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({ id: r.id as string, name: r.name as string, size: r.size as number, updatedAt: r.updated_at as string }));
  }
  const out: DemoMeta[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k?.startsWith("dsb:demo:")) continue;
    try {
      const s = JSON.parse(localStorage.getItem(k)!) as Stored;
      out.push({ id: k.slice("dsb:demo:".length), name: s.name, size: s.html.length, updatedAt: s.updatedAt });
    } catch {
      /* ignore a damaged entry */
    }
  }
  return out;
}

export async function saveDemoHtml(id: string, name: string, html: string, by: string): Promise<void> {
  if (new Blob([html]).size > MAX_DEMO_BYTES) throw new Error("File is larger than 3 MB");
  const updatedAt = new Date().toISOString();
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    const { error } = await sb.from("dsb_demo_files").upsert({ id, name, html, size: html.length, updated_by: by, updated_at: updatedAt });
    if (error) throw new Error(error.message);
    return;
  }
  try {
    localStorage.setItem(KEY(id), JSON.stringify({ name, html, updatedAt } satisfies Stored));
  } catch {
    throw new Error("This browser has no room left for the file (local mode keeps it in browser storage)");
  }
}

export async function removeDemoHtml(id: string): Promise<void> {
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    const { error } = await sb.from("dsb_demo_files").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  localStorage.removeItem(KEY(id));
}
