# 01 · Project Analysis & Visionary Improvement Plan

**Project:** DigiSheba BD (Digital Sheba BD) — digital products marketplace
**Date:** 2026-10-31 · **Status:** ✅ All improvements delivered & verified

---

## Part A — What I Found (Analysis of the Original Project)

The original app was a template-generated TanStack Start (SSR) project wired to a managed cloud Supabase. Roughly **2,000 lines** of bespoke code on top of ~5,500 lines of template.

### What already existed (and was kept in spirit)

| Working feature | Verdict |
|---|---|
| Home / Shop / Product pages, slide-over cart, wishlist | Good bones — rebuilt stronger |
| Checkout with manual bKash/Nagad/Rocket TrxID entry | Good BD-market idea — expanded |
| Email+Google auth, customer accounts, basic admin | Replaced with full role system |
| 12-product starter catalog, green design system | **Kept as-is** (data + tokens) |

### Critical problems discovered (12)

| # | Problem | Impact |
|---|---|---|
| 1 | **App could not run at all** without the managed cloud backend (offline — HTTP 530 when tested) | Nothing worked locally; hosting locked to one vendor |
| 2 | Dead header search — input had no handler | Core e-commerce function missing |
| 3 | **~15 fake links** — footer/header pointed to pages that didn't exist (About, Contact, FAQ, Policies, Blog…) | Broke trust; looked unfinished |
| 4 | Coupons & `site_settings` existed in the DB but were **never used**; coupons were hardcoded | Split-brain; no admin control |
| 5 | Hot Deals hardcoded on homepage, matched by price → silently broke when prices changed | Maintenance trap |
| 6 | **No way to grant admin access** from the UI (manual DB insert needed) | Owner locked out of their own admin |
| 7 | **No license-key delivery mechanism** — the store *sells license keys* but had nowhere to store/show them | The core business promise was unfulfillable |
| 8 | Products table empty in production; no product images | Empty storefront |
| 9 | Static order-confirmation page; **no order tracking**, no order-detail view | No after-purchase experience |
| 10 | Placeholder merchant numbers / WhatsApp number everywhere | Could not take real payments |
| 11 | **Client-side price tampering possible** — totals trusted from the browser at checkout | Revenue risk |
| 12 | Newsletter fake (state only), no SEO per page, AI finder dependent on a private cloud gateway | Dead weight |

### Root cause

The app's data, auth and AI were welded to a single vendor's infrastructure. Everything else was a symptom of that coupling — and of building UI before building the admin/ops layer a real business needs.

---

## Part B — The Vision (what "good" looks like)

> **A one-person business in Bangladesh can run this website alone:** customers browse and pay like on Daraz, and the owner controls *everything* — catalog, orders, payments, content, marketing, security — from one admin panel, with live notifications the moment an order lands.

Five design principles drove the rebuild:

1. **Runs anywhere, immediately.** Zero external services required. `npm install && npm run dev` and the business is demo-able today; static files deploy to any host later.
2. **Data layer is a plug.** One `DataAdapter` interface with two implementations — browser storage now, Supabase later — switched by a single env flag. No rewrite when scaling up.
3. **Everything editable.** If a customer can see it, the admin can change it: hero text, colors, sections, payment numbers, policies, FAQs, blog, testimonials — no code deploys for content.
4. **Operations first.** The admin panel is built around the actual workflow of selling digital products: verify payment → confirm → deliver the license key → customer sees it instantly.
5. **Honest payments.** bKash/Nagad/Rocket manual verification (the realistic option without a merchant gateway contract) plus a card checkout that's clearly sandboxed but architecturally ready for SSLCommerz.

---

## Part C — What Was Delivered (summary)

| Area | Before | After |
|---|---|---|
| **Run locally** | ❌ Impossible (old cloud backend offline) | ✅ `npm run dev`, self-seeding demo data |
| **Storefront** | 9 pages, 15 dead links | 20+ pages, every link real |
| **Search** | ❌ Dead input | ✅ Header search + shop filters (tested: "netflix" → 1 result) |
| **Cart & coupons** | Hardcoded coupons | DB-driven coupons with min-order/expiry/limits (tested: ৳2,499 → ৳2,249) |
| **Payments** | bKash/Nagad/Rocket TrxID | + **Card (sandbox, Luhn-validated)** + WhatsApp ordering; all toggled & configured from admin |
| **Order lifecycle** | pending → (manual DB edits) | pending → **Confirm payment** → **Deliver with license key** → customer sees key + prints invoice (tested end-to-end) |
| **Order tracking** | ❌ None | ✅ Public `/track-order` by code |
| **Admin panel** | 3 tabs | **14 modules** + live dashboard (KPIs, charts, cross-tab alerts with sound) |
| **Site settings** | ❌ Table unused | ✅ 7-tab control center (general, appearance, homepage, payments, security, backup, activity) |
| **Roles** | Manual DB insert | customer/staff/admin/super_admin — grant from UI, tested |
| **Price tampering** | Possible | Impossible — totals recomputed from product data (unit-tested) |
| **Backup** | ❌ | ✅ One-click JSON export/import/reset (tested) |
| **Supabase path** | Welded to the old vendor | `supabase/schema.sql` + import script + env flag (documented) |
| **Quality** | 3 tests | 11 tests, strict TypeScript clean, 33 routes browser-tested |

**Verification evidence** (all executed in a real browser during this build):

- Guest order via bKash TrxID → admin "Confirm payment" → license key delivered → public tracking shows *Delivered* → customer account shows key with copy button
- Card sandbox order auto-confirmed with `•••• 4242`
- Order placed in a **second browser tab** appeared on the admin dashboard **without reload** (Total orders 19 → 20 live) — the "super active dashboard" requirement
- Announcement text + accent color changed in admin → reflected on storefront instantly
- Contact form → admin inbox (unread badge); registration → account created; reset-to-seed wipes and restores cleanly

---

## Part D — Where the Business Goes Next (roadmap beyond delivery)

**Week 1 — Make it real (owner tasks)**
1. Admin → Site Settings → *General*: real phone, email, address, socials
2. *Payments*: replace demo numbers with your **real bKash/Nagad/Rocket merchant numbers** + WhatsApp
3. *Security*: change the super-admin password
4. *Products*: fix prices/stock, add real product images (URLs), remove what you don't sell
5. Take a backup (Backup tab) and store it somewhere safe

**Month 1 — Go live**
1. Create a free Supabase project → run `supabase/schema.sql` → flip `VITE_DATA_MODE=supabase` → import backup (`node scripts/supabase-import.mjs`) — detailed steps in doc 04
2. Deploy to a static host (Cloudflare Pages / Vercel / Netlify) — free tier is enough to start
3. Point your domain (e.g. `digisheba.com.bd`) at the host

**Quarter 1 — Scale payments & marketing**
1. Sign up for **SSLCommerz** (or bKash Merchant API) → plug into the prepared `PaymentGateway` interface → card payments go live
2. Use Coupons for campaigns; publish blog guides for SEO; grow the newsletter (CSV export → any mailer)
3. Consider WhatsApp Business API for automated order updates

---

*Detailed feature inventory → `02-FEATURES-MODULES-LIST.md` · Build log → `03-TASK-LIST.md` · How to run everything → `04-ADMIN-GUIDE-AND-HANDOVER.md`*
