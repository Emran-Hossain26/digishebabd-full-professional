# 05 - Supabase setup (accounts, roles, chat, demo upload)

The site runs in two modes, chosen by `VITE_DATA_MODE`:

| Mode | Where data lives | Sign-in |
|---|---|---|
| `local` (default) | The visitor's own browser | Demo accounts, development only |
| `supabase` | Your Supabase project | Supabase Auth (email + password, optional Google) |

Use `supabase` for the real, public site. In `local` mode nothing is shared between visitors, so chat, leads and orders never reach you.

## One-time setup

1. Supabase Dashboard > SQL Editor > New query. Paste all of `supabase/setup.sql` and run it. It is safe to run again.
2. Authentication > Providers > Email: keep it on. While testing you may turn off "Confirm email".
3. Authentication > URL Configuration: set Site URL to your site address and add it to Redirect URLs.
4. Open the site, register with the owner email, then run this once in the SQL Editor:
   ```sql
   update public.dsb_profiles set role = 'super_admin' where email = 'engremran.it@gmail.com';
   ```
5. Set these four variables locally (`.env`) and in Vercel > Settings > Environment Variables (type **Config**), then redeploy:
   `VITE_DATA_MODE=supabase`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (the publishable key), `VITE_SITE_URL`.
6. Sign in, open Admin > Settings > Backup and press **Load starter data** once.

Built-in defaults: `src/data/cloud-defaults.json` holds this project's Supabase URL and publishable key, and production builds use Supabase automatically (set `VITE_DATA_MODE=local` to opt out). The env vars above override the defaults, so Vercel needs no variables for the default project.

The publishable (anon) key is meant to be public. Never put the `service_role` key in a `VITE_` variable.

## Roles

| Role | Shown as | Can do |
|---|---|---|
| customer | Customer | Own orders, support tickets and chat |
| staff | Moderator | Orders, leads, chat, support, reviews and comments, key pool |
| admin | Admin | All of the above, plus catalogue, software, pages, coupons, settings, demo upload |
| super_admin | Super Admin | Everything, and the only role that can change roles |

Roles are enforced by the database (row-level security), not just by hidden buttons. A user cannot promote themselves. Super admin changes roles in Admin > Customers.

## Chat

A signed-in customer opens Account > Chat and starts a conversation. Moderators answer in Admin > Chat (unread count in the sidebar). Updates arrive live through Supabase Realtime.

## Demo upload

Admin > Software > edit > Links: upload one self-contained `mockup.html` (up to 3 MB). Visitors open it from the "Live demo" button at `/software/<slug>/demo`. It runs in an isolated frame, so it cannot read the site, and `localStorage` is unavailable inside it. With no upload, the built-in demo in `public/demos/` is shown.

### Demos are sign-in only

Visitors must be signed in to open any demo. Built-in demo files live in `api/_demos/` (not in `public/`, so they have no public URL) and are served by `api/demo.js`, which checks the visitor's Supabase session and stamps their email as a faint watermark. To add a built-in demo, put `name.html` in `api/_demos/` and set the software's Demo URL to `/demos/name.html` in Admin > Software. Uploaded demos (`dsb_demo_files`) are also readable only by signed-in users (run `supabase/setup.sql` again, or the one-line policy change in it).

## Cloud-mode behaviour to know

- Wallet, loyalty points and referral commission are switched off: they are numbers kept in the browser and cannot be trusted. Re-enable them only after moving checkout into a server function.
- Orders placed by visitors arrive as pending. Automatic license-key hand-over needs the key pool, which only moderators can read, so deliver keys from Admin > Orders.
- A guest tracks an order with its code plus the phone number used at checkout.
- Never store secrets (API keys, webhooks) in Site Settings: the settings row is publicly readable.
- Local-mode accounts and orders do not move to Supabase automatically. Export a backup first if you have real data.

## Services

The 24 IT services live in the dsb_services table (public read when published, admin write). After running setup.sql, sign in as admin and press **Load default services** in Admin > Services (or use Settings > Backup > Load starter data). Until then the Services page is empty. Leave a price empty to show Contract for price.
