-- Rollback for supabase/mortgage_financials.sql.
-- WARNING: permanently deletes every payment assumption entered in Admin
-- (listings.financials, showcase_homes.financials) and the saved finance settings.
-- The site keeps working afterwards using built-in defaults.

drop table if exists public.site_settings;

alter table public.listings drop column if exists financials;
alter table public.showcase_homes drop column if exists financials;

notify pgrst, 'reload schema';
