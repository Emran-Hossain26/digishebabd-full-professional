-- Run once in the Supabase SQL editor of an EXISTING project (new projects get this from setup.sql).
-- Adds the download counter table used by the software page and the admin dashboard.
create table if not exists public.dsb_downloads (
  id text primary key,
  owner text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dsb_downloads_owner_idx on public.dsb_downloads (owner);
alter table public.dsb_downloads enable row level security;

drop policy if exists dsb_downloads_sel on public.dsb_downloads;
drop policy if exists dsb_downloads_ins on public.dsb_downloads;
drop policy if exists dsb_downloads_upd on public.dsb_downloads;
drop policy if exists dsb_downloads_del on public.dsb_downloads;
create policy dsb_downloads_sel on public.dsb_downloads for select using (public.dsb_rank() >= 1);
create policy dsb_downloads_ins on public.dsb_downloads for insert with check (auth.uid() is not null and owner = auth.uid()::text);
create policy dsb_downloads_upd on public.dsb_downloads for update using (public.dsb_rank() >= 1) with check (public.dsb_rank() >= 1);
create policy dsb_downloads_del on public.dsb_downloads for delete using (public.dsb_rank() >= 1);
