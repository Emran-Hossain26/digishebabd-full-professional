# 04 · Admin Guide & Handover Manual

Everything the owner needs to run DigiSheba BD day-to-day — and to take it live (database, domain, hosting) when ready.

---

## 1 · Running the Website

```bash
cd "D:\PROJECTS VAULTS\Digital Sheba BD\DigitalShebaBD-main\DigitalShebaBD-main"
npm install     # first time only
npm run dev     # → open http://localhost:5199
```

| Account | Email | Password | Can do |
|---|---|---|---|
| **Super Admin** | `engremran.it@gmail.com` | `Admin@123` | Everything |
| Demo customer | `customer@demo.com` | `Demo@123` | Normal shopping |

> ⚠️ **First thing to do:** sign in as super admin → *Site Settings → Security → Change your password*.

Other commands: `npm run build` (production files → `dist/`), `npm run preview` (test the build), `npm test`, `npm run typecheck`.

---

## 2 · Daily Workflow — Selling an Order

1. **🛎️ Order lands.** A chime + toast + red badge fires on the admin panel — even if the panel is open in another tab/window. (Browser asks once for notification permission — allow it.)
2. **Verify payment.** *Admin → Orders* → click the pending order. The sheet shows the customer's TrxID and sender number. Open your bKash/Nagad/Rocket app, match the transaction, then press **Confirm payment**.
3. **Deliver.** In the same sheet, paste each item's **license key / credentials** into the delivery fields (auto-saves when you click away — the customer sees them *instantly* in their account and on their order page). Add a customer-visible delivery note if you like (e.g. "key also sent by SMS"), then press **Mark delivered**.
4. **That's it.** The customer's *My Orders* and the public *Track Order* page now show *Delivered* + the key with a copy button.

**Refunds / problems:** cancel the order (customer sees *Cancelled*) or edit the delivery note; for payment issues, check the invoice (printable from any order view).

---

## 3 · Managing the Catalog

- **Products** (*Admin → Products*): **New product** → name, brand, category, tagline, description, features (one per line), image URLs (optional — branded gradient art shows when empty), plans (label + price + optional old price for the strike-through), then toggle **Featured** (hero-adjacent placement), **Hot deal** (badge + deals section), **In stock**. Use *Duplicate* for similar items and bulk buttons for stock changes.
- **Categories** (*Admin → Categories*): emoji icon + name + description; arrows reorder them (homepage + shop order). Can't delete a category that still has products.
- **Hot-deals countdown**: *Site Settings → Homepage → "Hot-deals countdown ends at"* — set the campaign end; the homepage timer targets it.
- **Prices changing?** Past orders keep the price they were sold at — changing product prices never rewrites history.

---

## 4 · Marketing Controls

| What | Where | Effect |
|---|---|---|
| Coupon codes | *Admin → Coupons* | Percent or fixed ৳, min order, expiry, usage limit, pause. Customers apply in cart. |
| Announcement bar | *Site Settings → General* | Top strip on every page (sales, holidays) |
| Testimonials | *Admin → Testimonials* | Homepage social proof; visibility toggle per item |
| Blog | *Admin → Blog* | SEO-friendly guides; supports headings/bold/lists |
| FAQs | *Admin → FAQs* | Homepage + FAQ page, ordered |
| Homepage layout | *Site Settings → Homepage* | Show/hide each of the 8 sections |
| Accent color & default theme | *Site Settings → Appearance* | Whole-site recolor, 4 presets |
| Newsletter list | *Admin → Messages → Subscribers* | CSV export for mail campaigns |
| Socials & contacts | *Site Settings → General* | Footer icons + contact page |

---

## 5 · Payment Configuration (do this before real sales!)

*Site Settings → Payments*:

| Setting | What to enter |
|---|---|
| bKash / Nagad / Rocket | Your **real merchant number** + account type. This exact number is shown to customers at checkout — double-check it. |
| Instructions | The exact steps you want customers to follow (Send Money → TrxID → paste). |
| WhatsApp | Your number in international format without `+` (e.g. `8801712345678`). |
| Card | Keep **Sandbox ON** until a real gateway is connected — in sandbox no real money moves and orders auto-confirm for demonstration. Disable the Card method entirely if you prefer to hide it for now. |

**Taking card payments for real (later):** create an SSLCommerz (or bKash Merchant API) account → the checkout's payment step is a pluggable slot (`src/lib/payment.tsx`) designed for exactly this — the API exchange happens server-side once you're on Supabase (never put gateway secrets in the browser). No redesign needed.

---

## 6 · Roles & Security

- **Staff** — sees Dashboard, Orders, Products (read/write), Reviews, Messages. Good for an assistant who verifies payments.
- **Admin** — everything except changing people's roles.
- **Super Admin** — everything, including role assignment and full settings.
- Grant roles: *Admin → Customers* → role dropdown (super admin only). Change your own mind? You can't demote yourself — safety rail.
- **Block** a problematic account → they're signed out everywhere immediately.
- Forgot the admin password? Another super admin can reset it from *Customers → Details → Reset password* (generates a temporary password). In local mode, the last-resort fix is *Site Settings → Backup → Reset to seed* (wipes data!) — or clear the site's browser storage and re-import your last backup.

---

## 7 · Backups (important!)

*Site Settings → Backup*:

- **Download backup** — one JSON with *everything* (products, orders, customers, settings, pages…). **Do this weekly** and after any big catalog day.
- **Import backup** — replaces *all* current data with the file (use to restore or to move browsers).
- **Reset to seed** — demo state again (double-confirmed, warns first).

---

## 8 · Moving the Database to Supabase (when you're ready)

The app is already wired for it — the switch is ~10 minutes:

1. **Create the project.** [supabase.com](https://supabase.com) → New project (free tier is fine). Choose a region near Bangladesh (Singapore/Mumbai).
2. **Create the tables.** Copy the entire contents of [`supabase/schema.sql`](supabase/schema.sql) → Supabase Dashboard → **SQL Editor** → New query → paste → **Run**. You should see 14 tables.
3. **Copy your keys.** Supabase Dashboard → *Settings → API* → copy the **Project URL** and the **anon public** key.
4. **Configure the app.** In `.env`:
   ```env
   VITE_DATA_MODE=supabase
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...your-anon-key
   ```
   Restart `npm run dev`. The footer of the admin panel now reads `data mode: supabase`.
5. **Migrate your data.** Export a backup from the admin (do this while still in local mode), then:
   ```bash
   set SUPABASE_URL=https://your-project.supabase.co
   set SUPABASE_SERVICE_ROLE_KEY=eyJ...your-service-role-key   # Settings → API → service_role (server-side only!)
   node scripts/supabase-import.mjs digisheba-backup-XXXX.json
   ```
6. **Verify** — place a test order, see it in the admin, check the Supabase Table Editor shows the row.

**Security notes:** the *anon* key is safe in the browser (RLS controls access). The **service_role** key bypasses all security — use it only in this local import script, never in the website, never in git. When you go to production, tighten the starter RLS policies in `schema.sql` (comments in the file show where) and connect Supabase Auth for the staff logins.

---

## 9 · Domain & Hosting (when you're ready)

The production build is **static files** — it hosts anywhere, free or cheap:

**Option A — Cloudflare Pages (recommended, free):**
1. `npm run build` → produces `dist/`
2. Cloudflare Dashboard → *Workers & Pages* → *Create* → *Pages* → **Upload assets** → drag the `dist` folder
3. Site is live at `something.pages.example` — then: *Custom domains* → add `digisheba.com` (or `.com.bd`) and follow the DNS instructions at your registrar
4. **SPA routing:** add a `_redirects` file in `dist/` (or Pages dashboard rule) with: `/*  /index.html  200`

**Option B — Vercel / Netlify:** import the folder (or connect git later), framework = Vite, build = `npm run build`, output = `dist`. SPA rewrite rule same as above (Vercel: `vercel.json` with `"rewrites": [{"source": "/(.*)", "destination": "/index.html"}]`).

**Option C — cPanel/shared hosting:** upload the contents of `dist/` into `public_html`, add an `.htaccess` with the SPA rewrite:
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

**Environment variables on the host:** add the same three `VITE_*` values from `.env` in the host's dashboard (build-time variables) when you switch to Supabase mode.

**Go-live checklist:**
- [ ] Real merchant numbers + WhatsApp in *Site Settings → Payments*
- [ ] Super-admin password changed; demo accounts removed (*Customers → delete/Block*)
- [ ] Products/prices/stock reviewed; real images added
- [ ] Backup exported
- [ ] Announcement bar updated (not demo text)
- [ ] Test order placed end-to-end on the live domain

---

## 10 · Known Behaviors & Tips

- **Local mode data is per-browser.** Orders placed in Chrome won't appear in Firefox — this is by design until Supabase mode. (Demo customer accounts are per-browser too.)
- **The live dashboard** needs the admin panel open in *some* tab; orders from customer tabs of the same browser trigger the chime instantly.
- **Password reset emails** don't exist in local mode (no server) — use the temp-password feature in *Customers*.
- **Card sandbox** always succeeds for valid Luhn numbers; try `4242 4242 4242 4242`.
- **First run seeding:** if you ever want to re-seed manually, delete the site's localStorage (DevTools → Application → Local Storage → clear) or use *Backup → Reset to seed*.
- **Support hours text** ("9am–11pm") appears in checkout, tracking, FAQ — edit via *Site Settings → Payments → instructions* and the seeded FAQ/pages.
- All money displays use `৳` with thousand separators via `src/lib/format.ts` — change the symbol there if you ever add another currency.

---

## 11 · File Map (for future developers)

| Path | Contents |
|---|---|
| `src/data/` | types, seed, DataStore, adapters (local + supabase) |
| `src/context/` | auth, cart, theme providers |
| `src/lib/` | checkout math, payment metadata, format, SEO, crypto |
| `src/components/site/` | header, footer, product cards, mini-cart, order parts, markdown |
| `src/pages/` | storefront pages |
| `src/pages/admin/` | AdminApp (shell+routes) + 13 module pages |
| `src/components/ui/` | shadcn/ui primitives |
| `supabase/schema.sql` | database schema for migration |
| `scripts/supabase-import.mjs` | backup importer |
| `scripts/make-favicon.mjs` | regenerates the site icon (`public/favicon.ico`) |
| `src/test/` | unit tests |
| `01–04 *.md` | this documentation set |

**Conventions:** TypeScript strict; data access only through `db` / `useData` hooks; money as integers in BDT; new admin modules = one file in `src/pages/admin/` + one nav entry in `AdminApp.tsx`.
