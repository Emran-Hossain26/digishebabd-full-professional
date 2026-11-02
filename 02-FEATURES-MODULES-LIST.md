# 02 · Complete Features, Categories & Modules

Everything below is **implemented and tested**. 🛡️ = editable from the admin panels.

---

## 1 · Storefront (Customer-Facing)

### Pages (20+)

| Page | Route | Highlights |
|---|---|---|
| Home | `/` | 8 sections, each toggleable 🛡️ |
| Shop | `/shop` | Working search, category/price filters, 4 sort modes, grid/list, pagination |
| Product detail | `/product/:id` | Gallery, plan selector, qty, features, reviews, related, wishlist |
| Cart | `/cart` | Line editing, **plan switching**, coupon, summary |
| Checkout | `/checkout` | 3 steps, guest or signed-in, 5 payment methods |
| Order confirmation | `/order/:code` | Live status timeline, license keys, printable invoice |
| Track order (public) | `/track-order` | Look up any order by code |
| Auth | `/auth` | Sign in + register, redirect support, demo credentials shown |
| My Account | `/account` | 4 tabs: overview (stats + all license keys), orders, wishlist, profile/password |
| Blog list / post | `/blog`, `/blog/:slug` | 🛡️ full CRUD in admin |
| FAQ | `/faq` | 🛡️ admin-managed accordion |
| Contact | `/contact` | Form → admin inbox, WhatsApp button 🛡️ |
| About | `/about` | 🛡️ editable content |
| Policy pages | `/page/terms` `/page/privacy` `/page/refund` `/page/how-to-order` `/page/payment-methods` | 🛡️ all editable |
| 404 | any unknown route | Friendly recovery page |

### Home sections (each ON/OFF in 🛡️ Site Settings → Homepage)
1. Announcement bar (top of every page, editable text)
2. Hero — editable headline/subtitle/CTA/image
3. Trust bar — genuine · instant · warranty · support
4. Categories grid (live product counts)
5. **Hot Deals** — products flagged "deal" + live countdown 🛡️ (editable end time)
6. Best Sellers — popularity-ranked
7. How It Works — 4 steps
8. Testimonials 🛡️ · Blog preview 🛡️ · FAQ 🛡️ · Newsletter signup (stored, exportable)

### Customer features
- **Cart**: mini-cart drawer + full cart page, quantity steppers, plan switching, coupon validation with clear error messages
- **Wishlist**: heart on every card, persists per-account (guest too), wishlist tab in account
- **Checkout**: BD phone validation, email validation, order notes, order code `DS-YYMMDD-XXXX`
- **After purchase**: status timeline, license keys with copy button, printable invoice, reorder-friendly product links
- **Reviews**: write on product page → moderated by admin → shown with star averages
- **Theme**: light/dark toggle, remembered per browser; admin sets default + accent color
- SEO: per-page titles/descriptions; responsive mobile layout with drawer nav

---

## 2 · Payment Methods (all configurable 🛡️)

| Method | How it works | Admin controls |
|---|---|---|
| **bKash** | Show merchant number → customer sends money → enters TrxID + sender number → admin verifies | Enable/disable, number, account type (Merchant/Personal/Agent), instructions |
| **Nagad** | Same manual flow | Same |
| **Rocket** | Same manual flow | Same |
| **Card (sandbox)** | Visa/Mastercard form, Luhn + expiry validation, test card `4242…`; order auto-confirms; only last-4 stored | Enable/disable, sandbox toggle, customer-facing note; **live gateway (SSLCommerz/bKash API) plugs into the same checkout later** |
| **WhatsApp** | Creates the order, opens `wa.me` with a pre-written summary (items, total, name, phone) | Enable/disable, number |

Extra safeguards: totals always recomputed from product data (anti-tamper, unit-tested), coupon usage counters incremented server-side, TrxID format hints, verification notice with support hours.

---

## 3 · Admin Suite (`/admin`, role-guarded)

**Roles:** `customer < staff < admin < super_admin` — staff see sales + messages; admins see everything except role management; super admins can change roles. Sign-in required; blocked users are locked out instantly.

### 3.1 Dashboard (live)
- KPI cards: revenue (paid), total orders, **awaiting verification**, customers
- Revenue area chart (14 days) + orders-by-status bar chart
- Top products by revenue · out-of-stock list · recent orders
- Unread messages & reviews-awaiting-moderation panels
- **LIVE alerts**: new pending orders (from any tab/window) trigger a chime, toast, browser notification, and nav badge — verified cross-tab

### 3.2 Orders module
- Search (code/name/phone/TrxID) + status filter chips with counts
- Quick actions per row: **Verify** / **Deliver**
- Detail sheet: status timeline, payment verification panel (TrxID + sender), **per-item license-key delivery** (auto-saves), delivery note (customer-visible), internal admin note, printable invoice, cancel-with-confirm
- Full audit: every action logged to Activity

### 3.3 Products module
- Full CRUD with multi-plan editor (label/price/old-price rows), features list, image URLs, card-art gradient picker, popularity, **Featured / Hot-deal / In-stock** toggles
- Duplicate, bulk stock actions, category filter, search
- Delete protection: orders keep historical records

### 3.4 Categories module
- CRUD with emoji icons, descriptions, drag-free reorder, product counts, delete-guard when products still use the category

### 3.5 Coupons module
- Percent or fixed-৳, minimum order, expiry date, usage limit, active/pause toggle, usage counters, live status badges (Active/Expired/Limit reached)

### 3.6 Customers module
- Search, lifetime spend + order stats, detail dialog with order history
- **Role management** (super admin): customer → staff → admin → super_admin dropdown
- Block/unblock (kills sessions immediately) · temporary-password reset

### 3.7 Reviews moderation
- Pending/approved tabs, approve with one click, reject/delete with confirm

### 3.8 Testimonials · 3.9 FAQs · 3.10 Blog
- Full CRUD for each; FAQ + testimonial ordering & visibility toggles; blog with slug auto-generation, tags, cover image, draft/publish

### 3.11 Messages & Subscribers
- Inbox with unread badges, expandable messages, mailto reply, delete
- Newsletter subscriber list with **CSV export**

### 3.12 Content Pages
- Edit About / Terms / Privacy / Refund / How-to-Order / Payment-Methods with markdown-ish editor + live preview; updated timestamps

### 3.13 Site Settings (the super-admin control center) — 7 tabs
1. **General** — site name, tagline, contacts, socials, announcement bar
2. **Appearance** — accent color (green/blue/purple/orange, site-wide), default theme mode
3. **Homepage** — hero content, deals countdown end, section on/off switches
4. **Payments** — per-method enable + merchant numbers + account types, card sandbox config, WhatsApp number, customer instructions
5. **Security** — team/role overview, change own password, hardening notes
6. **Backup** — one-click JSON export, import (replaces all), reset-to-seed (double-confirmed)
7. **Activity** — timestamped log of every admin action

---

## 4 · Data & Technical Modules

| Module | Location | Purpose |
|---|---|---|
| Entity types | `src/data/types.ts` | 13 collections + SiteSettings, typed end-to-end |
| DataStore | `src/data/store.ts` | Reactive cache, cross-tab sync, backup/import/reset, activity log |
| LocalAdapter | `src/data/adapters/local.ts` | localStorage persistence + BroadcastChannel "live" sync |
| SupabaseAdapter | `src/data/adapters/supabase.ts` | Same interface for Supabase — activates via env flag |
| Seed data | `src/data/seed.ts` | 12 products, 7 categories, 17 sample orders, coupons, pages, posts, FAQs, testimonials, demo users |
| Checkout math | `src/lib/checkout.ts` | Pricing, coupon engine, BD phone/email validation, Luhn — unit-tested |
| Payment metadata | `src/lib/payment.tsx` | Brand badges, card form validation/formatting |
| Auth | `src/context/auth.tsx` + `src/lib/crypto.ts` | Roles, sessions, salted SHA-256 (demo-grade; Supabase Auth later) |
| Cart context | `src/context/cart.tsx` | Cart/wishlist/coupon with guest→user merge on sign-in |
| Theme | `src/context/theme.tsx` | Mode + accent application |
| Backup importer | `scripts/supabase-import.mjs` | One-time migration of a backup JSON into Supabase |
| Schema | `supabase/schema.sql` | Full Postgres schema + RLS starter policies |
| Tests | `src/test/` | 11 unit tests (pricing, coupons, validation, catalog) |

---

## 5 · Deliberate Limitations (with the upgrade path)

| Limitation today | Because | Upgrade path |
|---|---|---|
| Card charges are simulated | No merchant gateway account yet | SSLCommerz/bKash API into `PaymentGateway` slot — checkout UI already done |
| Passwords are demo-grade hashes | No server in local mode | Supabase Auth (bcrypt, server-side) — same login UI |
| Data lives per-browser | Local-first design | Supabase mode = shared database |
| Product images are URLs (no uploads) | Static hosting has no file storage | Supabase Storage later; URLs work everywhere today |
| Single store currency (৳) | BD market focus | Multi-currency trivial to add in `format.ts` |


---

## 6 · The 34-Feature Expansion (2026-11-02) — all with admin controls

Verified live: typecheck clean · 13/13 tests · build passes · browser-tested flows.

| # | Feature | Where customers see it | Where the admin controls it |
|---|---|---|---|
| 1 | **Key Pool + Auto-Delivery** | Keys appear in My Orders the moment payment is verified | Admin → Key Pool (import keys, per-product stats, auto-stock switch); auto-runs on "Verify" |
| 2 | **Reseller Pricing** | Extra discount line in cart/checkout for approved resellers | Customers → toggle reseller; Settings → Marketing (discount %, join note) |
| 3 | **Renewal Reminders** | Reminder SMS/WhatsApp before expiry | Admin → Renewals (urgency groups, send reminder, mark renewed); expiry set per order item ("Auto from plan") |
| 4 | **Cost & Profit Reports** | — | Product form "Your cost" field; Dashboard "Net profit (month)" = revenue − product costs − expenses |
| 5 | **Bangla/English Toggle** | 🌐 button in header; full UI translation | Settings → General → default language |
| 6 | **Support Tickets** | Account → Support: open tickets, threaded replies | Admin → Support Tickets (open/answered/closed, reply, close, badge) |
| 7 | **Wallet** | Account → Wallet (balance, history, top-up via WhatsApp); "Pay with wallet" at checkout | Customers → wallet top-up/deduct with notes; Settings → Marketing toggle |
| 8 | **Bundle Deals** | "This bundle includes" list on product page | Product form → bundle toggle + component picker |
| 9 | **Referral / Affiliate** | Account → Refer & Earn (code, share link, earnings); friend discount at checkout | Settings → Marketing (friend %, commission %); commission auto-credits wallet on payment confirm |
| 10 | **Loyalty Points** | Points balance in account menu; "Use my points" at checkout | Settings → Marketing (earn rate, redeem value); manual adjust in Customers |
| 11 | **Flash Sale Scheduler** | Sale price + "⚡ Flash Sale" badge during the window | Product form → sale price + start/end dates |
| 12 | **Notify Me** | "Notify me when available" on out-of-stock pages | Product → in-stock toggle; alert list per product; Settings → Marketing toggle |
| 13 | **Frequently Bought Together** | Cross-sell strip on product pages | Product form → cross-sell picker (up to 3) |
| 14 | **Gift a Product** | "This is a gift" + recipient email at checkout; gift badge on orders | Visible in order detail sheet |
| 15 | **Abandoned Cart Recovery** | Pre-written WhatsApp nudge | Admin → Abandoned Carts (idle carts, recoverable value, Nudge button); Settings → Marketing (hours) |
| 16 | **Real Stock Counts** | "N in stock" on product page | Product form → quantity (empty = unlimited); auto-decrement on payment, restore on cancel |
| 17 | **SMS Notifications** | Order placed / delivered / renewal texts | Settings → Integrations (provider, sender ID, API key); Admin → Notifications outbox |
| 18 | **WhatsApp Cloud API** | Auto order/delivery messages | Settings → Integrations (phone ID, token); outbox |
| 19 | **Expense Tracker** | — | Admin → Expenses (categories, monthly totals) → feeds Net profit |
| 20 | **Per-Module Permissions** | — | Settings → Security → permission matrix (19 modules × staff/admin); sidebar, routes & pages all gated |
| 21 | **Daily Sales Summary** | — | Settings → Marketing/Backup area; generated from live data |
| 22 | **Admin 2FA (TOTP)** | — | Settings → Security → enroll via authenticator app; login demands 6-digit code |
| 23 | **Invoice PDF** | Print-to-PDF invoice on every order view | — |
| 24 | **Auto-Backup** | — | Settings → Backup → auto snapshots (daily/weekly, keep N) |
| 25 | **PWA Installable App** | Install button in header; offline-capable shell; phone home-screen app | — |
| 26 | **SEO Pack** | Per-page OG tags, Product JSON-LD, sitemap.xml, robots | Settings → Integrations (meta description, OG image, Google verification) |
| 27 | **Live Chat** | Tawk.to widget site-wide | Settings → Integrations → property ID |
| 28 | **Recently Viewed** | Homepage strip | Settings → Marketing toggle |
| 29 | **Product Videos** | Embedded YouTube on product pages | Product form → video URL |
| 30 | **Compare Products** | Compare icon on products → /compare table | — |
| 31 | **Multi-Currency Display** | ৳/$ toggle in header | Settings → General → enable + USD rate |
| 32 | **Google Login** | "Continue with Google" button (activates with Supabase Auth) | Settings → Integrations toggle |
| 33 | **Blog Comments** | Comment threads on posts (moderated) | Admin → Blog → Comments tab (approve/reject) |
| 34 | **Reviews with Photos** | Screenshot thumbnails on reviews | Product form review photos (URLs → Supabase Storage later) |

**Live-test evidence:** wallet purchase (500→431৳, −120 pts, +3৳ referral commission to owner, ledger rows written) · key-pool auto-delivery (Verify → key auto-assigned, pool 15→14) · Bangla toggle (html lang=bn, হোম/শপ nav) · notify-me alert stored · permissions matrix & 2FA enrollment render · compare table with 2 products.
