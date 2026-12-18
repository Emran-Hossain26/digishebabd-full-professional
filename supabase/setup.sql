-- =====================================================================
-- Digital Sheba BD - complete Supabase setup (accounts, roles, data, chat, demos)
-- Run this WHOLE file once in: Supabase Dashboard > SQL Editor > New query > Run.
-- It is safe to run again: tables use IF NOT EXISTS and policies are re-created.
--
-- All objects are prefixed dsb_ so they never clash with other tables in the project.
-- Replaces the old supabase/schema.sql (which had no real access control).
--
-- Roles (dsb_profiles.role):
--   customer   - signed-in visitor: own orders, tickets and chat
--   staff      - shown in the app as "Moderator": orders, leads, chat, support, reviews
--   admin      - everything above plus catalogue, software, pages, coupons, settings, demos
--   super_admin- everything, and the only role that can change other people's roles
-- =====================================================================

-- ---------- Accounts -------------------------------------------------
create table if not exists public.dsb_profiles (
  id text primary key,                         -- = auth.users.id (as text)
  email text not null,
  name text not null default '',
  phone text not null default '',
  role text not null default 'customer'
    check (role in ('customer','reseller','staff','admin','super_admin')),
  blocked boolean not null default false,
  data jsonb not null default '{}'::jsonb,     -- extra account fields
  created_at timestamptz not null default now()
);

-- Role helper used by every policy. SECURITY DEFINER so it can read profiles without recursion.
create or replace function public.dsb_rank() returns int
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case p.role when 'super_admin' then 3 when 'admin' then 2 when 'staff' then 1 else 0 end
    from public.dsb_profiles p
    where p.id = auth.uid()::text and not p.blocked
  ), 0);
$$;

-- A profile row is created automatically for every new sign-up.
create or replace function public.dsb_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.dsb_profiles (id, email, name, phone)
  values (
    new.id::text,
    lower(new.email),
    coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists dsb_on_auth_user_created on auth.users;
create trigger dsb_on_auth_user_created after insert on auth.users
  for each row execute function public.dsb_new_user();

-- Nobody can promote themselves: ordinary users may only change name and phone.
create or replace function public.dsb_guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare r int := public.dsb_rank();
begin
  if auth.uid() is null then return new; end if;      -- SQL editor / service role
  new.id := old.id;
  if r < 2 then
    new.role := old.role; new.blocked := old.blocked; new.email := old.email; new.data := old.data;
  else
    if old.role = 'super_admin' and r < 3 then raise exception 'Only a super admin can change a super admin'; end if;
    if new.role <> old.role and r < 3 then raise exception 'Only a super admin can change roles'; end if;
  end if;
  return new;
end $$;

drop trigger if exists dsb_profile_guard on public.dsb_profiles;
create trigger dsb_profile_guard before update on public.dsb_profiles
  for each row execute function public.dsb_guard_profile();

alter table public.dsb_profiles enable row level security;
drop policy if exists dsb_profiles_select on public.dsb_profiles;
drop policy if exists dsb_profiles_update on public.dsb_profiles;
drop policy if exists dsb_profiles_delete on public.dsb_profiles;
create policy dsb_profiles_select on public.dsb_profiles for select using (id = auth.uid()::text or public.dsb_rank() >= 2);
create policy dsb_profiles_update on public.dsb_profiles for update using (id = auth.uid()::text or public.dsb_rank() >= 2) with check (id = auth.uid()::text or public.dsb_rank() >= 2);
create policy dsb_profiles_delete on public.dsb_profiles for delete using (public.dsb_rank() >= 3);

-- ---------- Document tables ------------------------------------------
-- Each holds one app collection: id, owner (copy of userId for policies) and the item as jsonb.
do $$
declare t text;
begin
  foreach t in array array[
    'products','categories','orders','coupons','reviews','testimonials','faqs','posts','pages',
    'messages','subscribers','activity','key_pool','tickets','ledger','expenses','outbox',
    'stock_alerts','cart_snapshots','comments','software','services','leads','chats','chat_messages','downloads'
  ] loop
    execute format('create table if not exists public.dsb_%I (
      id text primary key,
      owner text,
      data jsonb not null default ''{}''::jsonb,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now())', t);
    execute format('create index if not exists dsb_%s_owner_idx on public.dsb_%I (owner)', t, t);
    execute format('alter table public.dsb_%I enable row level security', t);
  end loop;
end $$;

create table if not exists public.dsb_settings (
  id text primary key default 'singleton',
  schema_version int not null default 5,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.dsb_settings enable row level security;

-- Uploaded demo (mockup.html) per software. Shown to signed-in visitors inside a sandboxed frame.
create table if not exists public.dsb_demo_files (
  id text primary key,                          -- = software id
  name text not null default 'mockup.html',
  html text not null,
  size int not null default 0,
  updated_by text,
  updated_at timestamptz not null default now()
);
alter table public.dsb_demo_files enable row level security;

-- ---------- Policies --------------------------------------------------
-- Helper: (re)create the four policies of a table from four expressions.
create or replace function public.dsb_policies(t text, sel text, ins text, upd text, del text) returns void
language plpgsql as $$
begin
  execute format('drop policy if exists %I on public.%I', t || '_sel', t);
  execute format('drop policy if exists %I on public.%I', t || '_ins', t);
  execute format('drop policy if exists %I on public.%I', t || '_upd', t);
  execute format('drop policy if exists %I on public.%I', t || '_del', t);
  execute format('create policy %I on public.%I for select using (%s)', t || '_sel', t, sel);
  execute format('create policy %I on public.%I for insert with check (%s)', t || '_ins', t, ins);
  execute format('create policy %I on public.%I for update using (%s) with check (%s)', t || '_upd', t, upd, upd);
  execute format('create policy %I on public.%I for delete using (%s)', t || '_del', t, del);
end $$;

do $$
declare
  t text;
  mod  text := 'public.dsb_rank() >= 1';
  adm  text := 'public.dsb_rank() >= 2';
  me   text := 'owner = auth.uid()::text';
begin
  -- Public content: anyone reads, admins write.
  foreach t in array array['products','categories','faqs','testimonials','pages'] loop
    perform public.dsb_policies('dsb_' || t, 'true', adm, adm, adm);
  end loop;

  -- Drafts stay hidden: only published rows are public.
  foreach t in array array['posts','software','services'] loop
    perform public.dsb_policies('dsb_' || t, '(data->>''published'') = ''true'' or ' || mod, adm, adm, adm);
  end loop;

  perform public.dsb_policies('dsb_coupons', '(data->>''active'') = ''true'' or ' || mod, adm, adm, adm);
  perform public.dsb_policies('dsb_expenses', adm, adm, adm, adm);
  perform public.dsb_policies('dsb_settings', 'true', adm, adm, adm);
  -- Demos are for signed-in visitors only (the viewer also needs a session; see api/demo.js).
  perform public.dsb_policies('dsb_demo_files', 'auth.uid() is not null', adm, adm, adm);

  -- Moderators only.
  foreach t in array array['key_pool','outbox'] loop
    perform public.dsb_policies('dsb_' || t, mod, mod, mod, mod);
  end loop;

  -- Anyone may submit; moderators read and manage.
  perform public.dsb_policies('dsb_leads', mod, 'public.dsb_rank() >= 1 or (data->>''status'') = ''new''', mod, mod);
  perform public.dsb_policies('dsb_messages', mod, 'true', mod, mod);
  perform public.dsb_policies('dsb_subscribers', mod, 'true', mod, mod);
  perform public.dsb_policies('dsb_stock_alerts', mod, 'true', mod, mod);
  perform public.dsb_policies('dsb_cart_snapshots', mod, 'true', mod, mod);
  perform public.dsb_policies('dsb_activity', mod, 'true', mod, mod);
  -- Downloads: a signed-in user logs their own download; moderators read the counts.
  perform public.dsb_policies('dsb_downloads', mod, 'auth.uid() is not null and ' || me, mod, mod);

  -- Orders: guests may place one (as pending); customers read their own; moderators manage.
  perform public.dsb_policies('dsb_orders', mod || ' or ' || me,
    mod || ' or ((owner is null or ' || me || ') and (data->>''status'') = ''pending'')', mod, mod);

  -- Own-record tables.
  perform public.dsb_policies('dsb_tickets', mod || ' or ' || me, mod || ' or ' || me, mod || ' or ' || me, mod);
  perform public.dsb_policies('dsb_chats', mod || ' or ' || me, mod || ' or ' || me, mod || ' or ' || me, mod);
  perform public.dsb_policies('dsb_ledger', mod || ' or ' || me, mod, mod, mod);

  -- Chat messages: a customer may only post into a chat they own, as themselves.
  perform public.dsb_policies('dsb_chat_messages', mod || ' or ' || me,
    mod || ' or (' || me || ' and (data->>''role'') = ''user'' and exists (select 1 from public.dsb_chats c where c.id = (dsb_chat_messages.data->>''chatId'') and c.owner = auth.uid()::text))',
    mod, mod);

  -- Reviews and blog comments appear only after a moderator approves them.
  perform public.dsb_policies('dsb_reviews', '(data->>''approved'') = ''true'' or ' || mod || ' or ' || me,
    mod || ' or (' || me || ' and (data->>''approved'') = ''false'')', mod, mod);
  perform public.dsb_policies('dsb_comments', '(data->>''approved'') = ''true'' or ' || mod,
    mod || ' or (data->>''approved'') = ''false''', mod, mod);
end $$;

drop function if exists public.dsb_policies(text, text, text, text, text);

-- ---------- Guest order tracking -------------------------------------
-- A guest can look up ONE order by code + the phone number used at checkout.
create or replace function public.dsb_track_order(p_code text, p_phone text) returns jsonb
language sql stable security definer set search_path = public as $$
  select o.data from public.dsb_orders o
  where upper(o.data->>'code') = upper(trim(p_code))
    and right(regexp_replace(coalesce(o.data->'customer'->>'phone', ''), '\D', '', 'g'), 10)
      = right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10)
  limit 1;
$$;
grant execute on function public.dsb_track_order(text, text) to anon, authenticated;

-- ---------- Live chat updates ----------------------------------------
do $$
declare t text;
begin
  foreach t in array array['dsb_chat_messages','dsb_chats','dsb_leads','dsb_orders'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- =====================================================================
-- AFTER running this file:
--  1. Register on the site with the owner email (Authentication > Providers > Email must be on).
--  2. Make that account the super admin by running this once:
--       update public.dsb_profiles set role = 'super_admin' where email = 'engremran.it@gmail.com';
--  3. Set VITE_DATA_MODE=supabase in .env and in Vercel, redeploy, sign in,
--     then Admin > Settings > "Load starter data" once.
--  4. Optional: Authentication > Providers > Email > turn off "Confirm email" while testing.
-- =====================================================================
