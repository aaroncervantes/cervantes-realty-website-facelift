-- Mortgage overhaul: per-property payment assumptions + site-wide finance settings.
-- Additive and idempotent: safe to run more than once; no existing data is changed.
-- Run in the Supabase SQL Editor for project pdlecpunupzyqreocjnn.
-- Rollback: supabase/mortgage_financials_rollback.sql

-- 1) Structured payment assumptions (HOA, Mello-Roos/CFD, tax, insurance,
--    offers, plans) with per-field status/source/date. '{}' = nothing entered,
--    which the site treats as "unknown" (never $0).
alter table public.listings
  add column if not exists financials jsonb not null default '{}'::jsonb;

alter table public.showcase_homes
  add column if not exists financials jsonb not null default '{}'::jsonb;

-- 2) Site-wide settings (planning rates, benchmarks, FHA/VA rules, loan limits).
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Public read site settings" on public.site_settings;
create policy "Public read site settings"
  on public.site_settings for select
  using (true);

drop policy if exists "admin write site settings" on public.site_settings;
create policy "admin write site settings"
  on public.site_settings for all
  to authenticated
  using (true) with check (true);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_site_settings_updated on public.site_settings;
create trigger trg_site_settings_updated
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- Ask PostgREST to pick up the new column/table immediately.
notify pgrst, 'reload schema';
