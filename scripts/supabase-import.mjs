#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// DigiSheba BD — one-time backup importer for Supabase.
//
// Usage:
//   1. Export a backup:  Admin → Site Settings → Backup → Download backup
//   2. Set env vars (or edit them below):
//        SUPABASE_URL=https://xxxx.supabase.co
//        SUPABASE_SERVICE_ROLE_KEY=eyJ...   (Settings → API → service_role)
//   3. Run:  node scripts/supabase-import.mjs digisheba-backup-2026-10-31.json
//
// ⚠️ Uses the SERVICE ROLE key (bypasses RLS) — run locally only, never ship
//    this key to the browser or commit it anywhere.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/supabase-import.mjs <backup.json>");
  process.exit(1);
}

const url = process.env.SUPABASE_URL ?? "PASTE_YOUR_PROJECT_URL";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "PASTE_YOUR_SERVICE_ROLE_KEY";
if (url.startsWith("PASTE") || key.startsWith("PASTE")) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables first.");
  process.exit(1);
}

const sb = createClient(url, key);

const COLLECTIONS = [
  "products", "categories", "orders", "users", "coupons", "reviews",
  "testimonials", "faqs", "posts", "pages", "messages", "subscribers", "activity",
];

const JSON_COLS = {
  products: ["plans", "features", "images"],
  orders: ["items", "customer", "payment"],
  posts: ["tags"],
};

const camelToSnake = (s) => s.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());

function toRow(item, jsonCols) {
  const row = {};
  for (const [k, v] of Object.entries(item)) {
    if (v === undefined) continue;
    row[camelToSnake(k)] = jsonCols.includes(k) ? JSON.stringify(v) : v;
  }
  return row;
}

const dump = JSON.parse(readFileSync(file, "utf8"));
if (dump.app !== "digisheba-bd") {
  console.error("Not a DigiSheba BD backup file.");
  process.exit(1);
}

console.log(`Importing backup from ${dump.exportedAt} …`);

for (const k of COLLECTIONS) {
  const rows = (dump.data[k] ?? []).map((it) => toRow(it, JSON_COLS[k] ?? []));
  if (rows.length === 0) {
    console.log(`  · ${k}: empty, skipped`);
    continue;
  }
  const { error } = await sb.from(k).upsert(rows);
  if (error) {
    console.error(`  ✗ ${k}: ${error.message}`);
    process.exitCode = 1;
  } else {
    console.log(`  ✓ ${k}: ${rows.length} row(s)`);
  }
}

// Settings singleton
{
  const s = dump.settings ?? {};
  const row = { id: "singleton", ...toRow(s, ["socials", "announcement", "hero", "theme", "sections", "deals", "payments"]) };
  const { error } = await sb.from("site_settings").upsert(row);
  if (error) {
    console.error(`  ✗ site_settings: ${error.message}`);
    process.exitCode = 1;
  } else {
    console.log("  ✓ site_settings");
  }
}

console.log(process.exitCode ? "\nDone with errors." : "\nDone — your Supabase now mirrors the local store.");
