// Payment details for the /support page (bKash number, bank details and the two QR pictures).
// Edited in Admin → Site Settings → Support. Kept in its own dsb_settings row ("support"), so the QR pictures
// are only downloaded by the /support page and the admin screen, never at site start-up.
// Cloud mode: public read, admin write. Local mode: this browser.

import { CLOUD_MODE, getSupabase } from "@/data/supabase-client";

export type SupportConfig = {
  bkashNumber: string;
  bkashQr: string;
  bankName: string;
  bankHolder: string;
  bankAccount: string;
  bankRouting: string;
  banglaQr: string;
  reference: string;
};

export const SUPPORT_DEFAULTS: SupportConfig = {
  bkashNumber: "01924-437817",
  bkashQr: "/images/bkash-qr.jpg",
  bankName: "Eastern Bank PLC",
  bankHolder: "MD EMRAN HOSSAIN",
  bankAccount: "1071*****9111",
  bankRouting: "",
  banglaQr: "/images/bangla-qr.jpg",
  reference: "DigiPrint Support",
};

const ROW = "support";
const KEY = "dsb:support";

function merge(raw: unknown): SupportConfig {
  const out = { ...SUPPORT_DEFAULTS };
  if (raw && typeof raw === "object") {
    for (const k of Object.keys(out) as (keyof SupportConfig)[]) {
      const v = (raw as Record<string, unknown>)[k];
      if (typeof v === "string") out[k] = v;
    }
  }
  return out;
}

export async function getSupport(): Promise<SupportConfig> {
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    const { data, error } = await sb.from("dsb_settings").select("data").eq("id", ROW).maybeSingle();
    if (error) throw new Error(error.message);
    return merge(data?.data);
  }
  try {
    return merge(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return { ...SUPPORT_DEFAULTS };
  }
}

export async function saveSupport(cfg: SupportConfig): Promise<void> {
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    const { error } = await sb.from("dsb_settings").upsert({ id: ROW, data: cfg });
    if (error) throw new Error(error.message);
    return;
  }
  localStorage.setItem(KEY, JSON.stringify(cfg));
}

export async function resetSupport(): Promise<void> {
  if (CLOUD_MODE) {
    const sb = await getSupabase();
    const { error } = await sb.from("dsb_settings").delete().eq("id", ROW);
    if (error) throw new Error(error.message);
    return;
  }
  localStorage.removeItem(KEY);
}
