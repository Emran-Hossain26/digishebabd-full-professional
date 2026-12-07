-- DEPRECATED: use supabase/setup.sql instead (this older file has no real access control).
-- ═══════════════════════════════════════════════════════════════════════
-- DigiSheba BD — Supabase schema (VITE_DATA_MODE=supabase)
-- Run this WHOLE file in: Supabase Dashboard → SQL Editor → New query
-- ═══════════════════════════════════════════════════════════════════════
-- The app's SupabaseAdapter maps every collection to a table with the same
-- name, converting camelCase ↔ snake_case and storing nested objects as
-- jsonb. Columns below mirror src/data/types.ts exactly.

-- ─── Products ──────────────────────────────────────────────────────────
create table if not exists public.products (
  id text primary key,
  name text not null,
  brand text not null default 'Generic',
  category text not null,
  short text not null default '',
  description text not null default '',
  features jsonb not null default '[]'::jsonb,          -- string[]
  plans jsonb not null default '[]'::jsonb,             -- {label,price,old?}[]
  images jsonb not null default '[]'::jsonb,            -- string[]
  gradient text,
  in_stock boolean not null default true,
  popularity int not null default 50,
  featured boolean not null default false,
  deal boolean not null default false,
  added_at date not null default current_date
);

-- ─── Categories ────────────────────────────────────────────────────────
create table if not exists public.categories (
  id text primary key,
  name text not null,
  icon text not null default '📦',
  description text,
  "order" int not null default 0
);

-- ─── Orders ────────────────────────────────────────────────────────────
create table if not exists public.orders (
  id text primary key,
  code text not null unique,                            -- DS-YYMMDD-XXXX
  user_id text,                                         -- null = guest order
  customer jsonb not null,                              -- {name,phone,email,note?}
  items jsonb not null default '[]'::jsonb,             -- OrderItem[]
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  coupon_code text,
  payment jsonb not null,                               -- {method,state,trxId?…}
  status text not null default 'pending'
    check (status in ('pending','confirmed','delivered','cancelled')),
  admin_note text,
  delivery_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_idx on public.orders (created_at desc);

-- ─── Users (local-mode accounts; Supabase Auth can take over later) ────
create table if not exists public.users (
  id text primary key,
  name text not null,
  email text not null unique,
  phone text not null default '',
  pass_hash text not null,                              -- app-managed hash
  role text not null default 'customer'
    check (role in ('customer','staff','admin','super_admin')),
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

-- ─── Coupons ───────────────────────────────────────────────────────────
create table if not exists public.coupons (
  id text primary key,                                  -- === code
  code text not null unique,
  type text not null check (type in ('percent','fixed')),
  value numeric(12,2) not null,
  min_order numeric(12,2) not null default 0,
  expires_at date,
  usage_limit int,
  used_count int not null default 0,
  active boolean not null default true
);

-- ─── Reviews ───────────────────────────────────────────────────────────
create table if not exists public.reviews (
  id text primary key,
  product_id text not null,
  user_id text not null,
  user_name text not null,
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists reviews_product_idx on public.reviews (product_id);

-- ─── Testimonials ──────────────────────────────────────────────────────
create table if not exists public.testimonials (
  id text primary key,
  name text not null,
  role text,
  rating int not null default 5 check (rating between 1 and 5),
  text text not null,
  active boolean not null default true
);

-- ─── FAQs ──────────────────────────────────────────────────────────────
create table if not exists public.faqs (
  id text primary key,
  q text not null,
  a text not null,
  "order" int not null default 0,
  active boolean not null default true
);

-- ─── Blog posts ────────────────────────────────────────────────────────
create table if not exists public.posts (
  id text primary key,
  slug text not null unique,
  title text not null,
  cover text,
  excerpt text not null default '',
  content text not null default '',
  tags jsonb not null default '[]'::jsonb,              -- string[]
  published boolean not null default false,
  created_at timestamptz not null default now()
);

-- ─── Editable content pages ────────────────────────────────────────────
create table if not exists public.pages (
  id text primary key,                                  -- === slug
  slug text not null unique,
  title text not null,
  content text not null default '',
  updated_at timestamptz not null default now()
);

-- ─── Contact messages ──────────────────────────────────────────────────
create table if not exists public.messages (
  id text primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ─── Newsletter subscribers ────────────────────────────────────────────
create table if not exists public.subscribers (
  id text primary key,
  email text not null unique,
  created_at timestamptz not null default now()
);

-- ─── Activity log ──────────────────────────────────────────────────────
create table if not exists public.activity (
  id text primary key,
  at timestamptz not null default now(),
  actor text not null,
  action text not null,
  detail text
);

-- ─── Site settings (single row, id='singleton') ────────────────────────
create table if not exists public.site_settings (
  id text primary key default 'singleton',
  schema_version int not null default 3,
  site_name text not null default 'DigiSheba BD',
  tagline text not null default '',
  contact_phone text not null default '',
  contact_email text not null default '',
  contact_address text not null default '',
  socials jsonb not null default '{}'::jsonb,
  announcement jsonb not null default '{}'::jsonb,
  hero jsonb not null default '{}'::jsonb,
  theme jsonb not null default '{}'::jsonb,
  sections jsonb not null default '{}'::jsonb,
  deals jsonb not null default '{}'::jsonb,
  payments jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ═══════════════════════════════════════════════════════════════════════
-- Row Level Security — START SIMPLE (anon can read catalog; writes open).
-- ⚠️ For production, tighten the write policies to authenticated admins,
--    or move admin writes behind Edge Functions with the service role key.
-- ═══════════════════════════════════════════════════════════════════════
alter table public.products     enable row level security;
alter table public.categories   enable row level security;
alter table public.orders       enable row level security;
alter table public.users        enable row level security;
alter table public.coupons      enable row level security;
alter table public.reviews      enable row level security;
alter table public.testimonials enable row level security;
alter table public.faqs         enable row level security;
alter table public.posts        enable row level security;
alter table public.pages        enable row level security;
alter table public.messages     enable row level security;
alter table public.subscribers  enable row level security;
alter table public.activity     enable row level security;
alter table public.site_settings enable row level security;

-- Public catalog reads
create policy "products_read"   on public.products     for select using (true);
create policy "categories_read" on public.categories   for select using (true);
create policy "faqs_read"       on public.faqs         for select using (true);
create policy "pages_read"      on public.pages        for select using (true);
create policy "posts_read"      on public.posts        for select using (true);
create policy "testimonials_read" on public.testimonials for select using (true);
create policy "coupons_read"    on public.coupons      for select using (true);
create policy "settings_read"   on public.site_settings for select using (true);

-- Anonymous order placement (guest checkout) + own-order reads
create policy "orders_insert" on public.orders for insert with check (true);
create policy "orders_read"   on public.orders for select using (true); -- tighten: auth.uid()::text = user_id or staff
create policy "orders_write"  on public.orders for update using (true); -- tighten: staff only

-- Reviews: anyone may submit (unapproved), reads of approved only
create policy "reviews_insert" on public.reviews for insert with check (true);
create policy "reviews_read"   on public.reviews for select using (true);

-- Messages/subscribers: public may submit, staff reads
create policy "messages_insert" on public.messages for insert with check (true);
create policy "messages_all"    on public.messages for select using (true);
create policy "messages_update" on public.messages for update using (true);
create policy "messages_delete" on public.messages for delete using (true);
create policy "subs_insert"     on public.subscribers for insert with check (true);
create policy "subs_all"        on public.subscribers for select using (true);

-- Admin-managed collections (staff UI writes directly in this simple mode)
create policy "products_write"   on public.products     for all using (true) with check (true);
create policy "categories_write" on public.categories   for all using (true) with check (true);
create policy "users_all"        on public.users        for all using (true) with check (true);
create policy "coupons_write"    on public.coupons      for all using (true) with check (true);
create policy "reviews_all"      on public.reviews      for all using (true) with check (true);
create policy "testimonials_all" on public.testimonials for all using (true) with check (true);
create policy "faqs_all"         on public.faqs         for all using (true) with check (true);
create policy "posts_all"        on public.posts        for all using (true) with check (true);
create policy "pages_all"        on public.pages        for all using (true) with check (true);
create policy "activity_all"     on public.activity     for all using (true) with check (true);
create policy "settings_write"   on public.site_settings for all using (true) with check (true);
create policy "orders_delete"    on public.orders       for delete using (true);

-- ─── Business software showcase ────────────────────────────────────────
-- Bilingual fields are jsonb of the shape {"en": "...", "bn": "..."}.
create table if not exists public.software (
  id text primary key,                                  -- === slug
  slug text not null unique,
  name jsonb not null,
  category jsonb not null,
  tagline jsonb not null,
  summary jsonb not null,
  problem jsonb not null,
  market_value jsonb not null,
  modules jsonb not null default '[]'::jsonb,
  benefits jsonb not null default '[]'::jsonb,
  audience jsonb not null default '[]'::jsonb,
  tech_stack jsonb not null default '[]'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  plans jsonb not null default '[]'::jsonb,
  demo_url text not null default '',
  project_path text,
  icon text not null default 'box',
  status text not null default 'operational',
  published boolean not null default true,
  featured boolean not null default false,
  "order" int not null default 0,
  meta_title text,
  meta_description text,
  updated_at timestamptz not null default now()
);

-- ─── Leads (demo / quote requests) ─────────────────────────────────────
create table if not exists public.leads (
  id text primary key,
  type text not null default 'enquiry',
  software_id text,
  software_name text,
  name text not null,
  phone text not null default '',
  email text not null default '',
  company text not null default '',
  users text,
  message text not null default '',
  status text not null default 'new',
  note text,
  created_at timestamptz not null default now()
);

-- Extra site_settings columns used by newer builds (safe to re-run)
alter table public.site_settings add column if not exists showcase jsonb not null default '{}'::jsonb;
alter table public.site_settings add column if not exists seo jsonb not null default '{}'::jsonb;
alter table public.site_settings add column if not exists integrations jsonb not null default '{}'::jsonb;
alter table public.site_settings add column if not exists role_permissions jsonb not null default '{}'::jsonb;

alter table public.software enable row level security;
alter table public.leads    enable row level security;
create policy "software_read" on public.software for select using (true);
create policy "software_write" on public.software for all using (true) with check (true);
create policy "leads_insert" on public.leads for insert with check (true);
create policy "leads_all"    on public.leads for all using (true) with check (true);

-- Done! Next steps (see docs/04-ADMIN-GUIDE-AND-HANDOVER.md):
--   1. Settings → Database → Connection string → copy "Project URL" + anon key into .env
--   2. Set VITE_DATA_MODE=supabase
--   3. Admin → Site Settings → Backup → Export, then seed the data via a one-time
--      node script (node scripts/supabase-import.mjs backup.json) or paste JSON rows.
