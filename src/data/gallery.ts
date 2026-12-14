// Software screenshots are kept outside the software rows so the big pictures never slow down the
// site's first load. Cloud mode stores them in dsb_settings under the id "gallery:<slug>"
// (public read, admin write). Local mode keeps them in this browser.

import { CLOUD_MODE, getSupabase } from "@/data/supabase-client";

const rowId = (slug: string) => `gallery:${slug}`;
const KEY = (slug: string) => `dsb:gallery:${slug}`;

export async function getGallery(slug: string): Promise<string[]> {
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    const { data, error } = await sb.from("dsb_settings").select("data").eq("id", rowId(slug)).maybeSingle();
    if (error) throw new Error(error.message);
    const imgs = (data?.data as { images?: unknown } | undefined)?.images;
    return Array.isArray(imgs) ? imgs.filter((x): x is string => typeof x === "string") : [];
  }
  try {
    return JSON.parse(localStorage.getItem(KEY(slug)) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export async function saveGallery(slug: string, images: string[]): Promise<void> {
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    if (images.length === 0) {
      const { error } = await sb.from("dsb_settings").delete().eq("id", rowId(slug));
      if (error) throw new Error(error.message);
      return;
    }
    const { error } = await sb.from("dsb_settings").upsert({ id: rowId(slug), data: { images } });
    if (error) throw new Error(error.message);
    return;
  }
  if (images.length === 0) localStorage.removeItem(KEY(slug));
  else localStorage.setItem(KEY(slug), JSON.stringify(images));
}
