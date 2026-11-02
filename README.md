# DigiSheba BD — Digital Products Marketplace

A complete, self-contained e-commerce website for a Bangladeshi digital-products business: storefront + super-admin control suite, bKash/Nagad/Rocket + card checkout, and a pluggable data layer (browser storage today, your own Supabase whenever you're ready).

## Quick start

```bash
npm install
npm run dev        # → http://localhost:5199
```

That's it. The app seeds itself with a full demo catalog (12 products, orders, coupons, pages) on first run — zero configuration, zero external services.

| Demo account | Email | Password |
|---|---|---|
| **Super Admin** | `engremran.it@gmail.com` | `Admin@123` |
| Customer | `customer@demo.com` | `Demo@123` |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build → `dist/` (static — host anywhere) |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (checkout, pricing, catalog) |

## Documentation

1. **`01-PROJECT-ANALYSIS-AND-VISION.md`** — what we found, what we rebuilt and why
2. **`02-FEATURES-MODULES-LIST.md`** — every feature, page, and admin module
3. **`03-TASK-LIST.md`** — the full staged task checklist
4. **`04-ADMIN-GUIDE-AND-HANDOVER.md`** — admin manual, payments guide, **Supabase migration steps, domain & hosting deployment**

## Architecture in one paragraph

Vite + React 19 + TypeScript SPA, Tailwind v4 + shadcn/ui, react-router v7. All data flows through one reactive `DataStore` (`src/data/store.ts`) behind a `DataAdapter` interface: `LocalAdapter` (localStorage + BroadcastChannel — gives the admin dashboard live cross-tab updates) is active by default; `SupabaseAdapter` (`src/data/adapters/supabase.ts`) activates with `VITE_DATA_MODE=supabase` + your keys after running `supabase/schema.sql`. Payments are pluggable: manual bKash/Nagad/Rocket (TrxID → admin verification) and a sandbox card gateway today; SSLCommerz/bKash API drop into the same interface later.

## Where things live

```
src/
  data/          types, seed catalog, DataStore + adapters (local & supabase)
  context/       auth, cart/wishlist/coupon, theme
  lib/           checkout math, payment metadata, formatting, SEO, crypto
  components/
    site/        header, footer, product cards, mini-cart, order parts…
    admin/       shared admin bits
    ui/          shadcn/ui components
  pages/         storefront pages
  pages/admin/   dashboard, orders, products, …, site settings
supabase/schema.sql        run once in Supabase SQL Editor when migrating
scripts/supabase-import.mjs one-time backup importer for Supabase
```
