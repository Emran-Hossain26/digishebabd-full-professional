# AI Agents — Architecture Notes (post-rebuild, 2026-10-31)

This project is a **self-contained Vite + React SPA** (rebuilt from the original
cloud-template scaffold — no external template service, no vendor lock-in).
Do not reintroduce the old SSR framework, its cloud SDKs, or direct Supabase
imports in components.

Key decisions (keep them when editing):

- **All data access goes through `src/data/store.ts`** (`db` singleton + `useData`/`useSettings` hooks) behind the `DataAdapter` interface (`src/data/adapters/types.ts`). Never call localStorage or supabase-js from components.
- **Two adapters:** `local.ts` (default, localStorage + BroadcastChannel) and `supabase.ts` (activates with `VITE_DATA_MODE=supabase`). New collections must be added to BOTH, to `Collections` in `src/data/types.ts`, to `COLLECTIONS` lists in the store + adapters, and to `supabase/schema.sql`.- **Totals are always recomputed** from product data via `src/lib/checkout.ts` — never trust cart-displayed prices.
- **Roles:** `customer < staff (shown as Moderator) < admin < super_admin` (`ROLE_RANK` in `src/context/auth.tsx`). Gate admin UI by role, not by hiding links.
- **Admin modules:** one file per module in `src/pages/admin/`, registered in `AdminApp.tsx`; log mutations with `db.logActivity`.
- **Payments:** method metadata in `src/lib/payment.tsx`; card gateway is a pluggable sandbox — real gateways (SSLCommerz/bKash API) belong behind a server once Supabase is active.
- Seed data lives in `src/data/seed.ts`; tests in `src/test/` must keep passing (`npm test`), and `npx tsc --noEmit` must stay clean.
- Documentation set: `01`–`04 *.md` in the project root — update them when behavior changes.

- **Cloud mode:** `supabase.ts` stores each collection as `dsb_<name>(id, owner, data jsonb)`; accounts use Supabase Auth + `dsb_profiles`. Security is row-level security in `supabase/setup.sql` — change policies there, not in the UI. See `05-SUPABASE-SETUP.md`.
