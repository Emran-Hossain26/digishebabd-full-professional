// Login-only demo viewer. GET /api/demo?f=<file>.html with "Authorization: Bearer <Supabase access token>".
// The token is checked with Supabase Auth; only then is the demo HTML returned (watermarked with the viewer's email).
// The Supabase URL and publishable key below are public values (they are also in the site bundle).

import { loadDemo } from "./_demo-html.js";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://hosdsbttycimeovsbdkr.supabase.co";
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_VyGM4wcQuug8boittwuKxw_-FIZq15G";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");

  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return res.status(401).json({ error: "Sign in to view the demo." });

  let user;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` } });
    if (!r.ok) return res.status(401).json({ error: "Your session has expired. Please sign in again." });
    user = await r.json();
  } catch {
    return res.status(502).json({ error: "Could not verify your sign-in. Try again." });
  }

  // Blocked accounts keep a valid token for a while, so check the profile too (a user can read their own row).
  try {
    const pr = await fetch(`${SUPABASE_URL}/rest/v1/dsb_profiles?id=eq.${encodeURIComponent(user.id)}&select=blocked`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` } });
    if (pr.ok) {
      const rows = await pr.json();
      if (rows[0]?.blocked) return res.status(403).json({ error: "This account has been blocked. Contact support." });
    }
  } catch {
    /* if the profile lookup fails, the verified session still counts */
  }

  const html = loadDemo(String(req.query.f || ""), user.email || user.id);
  if (!html) return res.status(404).json({ error: "Demo not found." });
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.status(200).send(html);
}
