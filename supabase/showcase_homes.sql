-- SoCal's New Homes browse-only showcase CMS + media storage.
-- Run in Supabase SQL Editor for project pdlecpunupzyqreocjnn.

create table if not exists public.showcase_homes (
  id bigint generated always as identity primary key,
  slug text unique not null,
  title text not null,
  area text not null,
  from_price numeric not null,
  price_high numeric,
  beds text not null default '',
  baths text not null default '',
  sqft text not null default '',
  style text not null default '',
  blurb text not null default '',
  compare_to_resale text[] not null default '{}',
  why_buyers text not null default '',
  hoa text not null default '',
  special_assessments text not null default '',
  incentives text not null default 'Varies — often changes monthly',
  verified_date text not null default '',
  image text not null default '',
  gallery text[] not null default '{}',
  video_url text not null default '',
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Upgrade path if an older thin table already exists
alter table public.showcase_homes add column if not exists price_high numeric;
alter table public.showcase_homes add column if not exists why_buyers text not null default '';
alter table public.showcase_homes add column if not exists hoa text not null default '';
alter table public.showcase_homes add column if not exists special_assessments text not null default '';
alter table public.showcase_homes add column if not exists incentives text not null default 'Varies — often changes monthly';
alter table public.showcase_homes add column if not exists verified_date text not null default '';
alter table public.showcase_homes add column if not exists video_url text not null default '';

alter table public.showcase_homes enable row level security;

drop policy if exists "Public read published showcase" on public.showcase_homes;
create policy "Public read published showcase"
  on public.showcase_homes for select
  using (is_published = true);

drop policy if exists "admin read all showcase" on public.showcase_homes;
create policy "admin read all showcase"
  on public.showcase_homes for select
  to authenticated
  using (true);

drop policy if exists "admin write showcase" on public.showcase_homes;
create policy "admin write showcase"
  on public.showcase_homes for all
  to authenticated
  using (true) with check (true);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_showcase_homes_updated on public.showcase_homes;
create trigger trg_showcase_homes_updated
  before update on public.showcase_homes
  for each row execute function public.set_updated_at();

-- Public media bucket for listing + showcase galleries
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-media',
  'listing-media',
  true,
  52428800,
  array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read listing media" on storage.objects;
create policy "Public read listing media"
  on storage.objects for select
  using (bucket_id = 'listing-media');

drop policy if exists "Admin upload listing media" on storage.objects;
create policy "Admin upload listing media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'listing-media');

drop policy if exists "Admin update listing media" on storage.objects;
create policy "Admin update listing media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'listing-media')
  with check (bucket_id = 'listing-media');

drop policy if exists "Admin delete listing media" on storage.objects;
create policy "Admin delete listing media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'listing-media');

-- Upsert all vague showcase communities (public copy; blank photos).
-- Safe to re-run — conflicts on slug. Clears verified_date (no longer shown).
insert into public.showcase_homes (
  slug, title, area, from_price, price_high, beds, baths, sqft, style, blurb,
  compare_to_resale, why_buyers, hoa, special_assessments, incentives,
  verified_date, image, gallery, video_url, sort_order, is_published
) values
(
  'aeris-at-fontana',
  'Aeris at Fontana',
  'Fontana',
  998990,
  null,
  '4',
  '3–4',
  '2,615–2,761',
  'Detached single-family · detached ADU · 2-car garage',
  'A small community of 18 new single-family homes in Fontana, each planned with a detached two-bedroom, two-bath ADU. Choose from three four-bedroom plans with open layouts, owned solar, and EV-ready garages, with no HOA. Presales are open, and the current estimated completion is 2027.',
  array[
    'A detached ADU planned from day one vs. Fontana resale, where adding one usually means permits, construction, and a separate budget.',
    'New systems and owned solar vs. older homes that may need credits or updates after inspection.',
    'No HOA dues, but a city special tax applies — model the full monthly with SoCal’s New Homes before you compare it with resale.'
  ],
  'Ask SoCal’s New Homes for availability, incentives, and a private tour. Bed, bath, and square-footage figures describe the main home and do not include the ADU. Prices and availability are based on currently published information and can change without notice.',
  'No HOA per builder — confirm current',
  'City CFD No. 110M: $987.36/yr for 2026–27 — confirm parcel',
  'Varies — often changes monthly',
  '',
  '',
  '{}',
  '',
  0,
  true
),
(
  'gated-north-fontana-townhomes',
  'Gated New Townhomes',
  'North Fontana Area',
  525000,
  null,
  '3–4',
  '2.5',
  '1,500–1,700',
  'Two-story townhomes · 2-car garage',
  'Discover a limited collection of newly built townhomes in a gated North Fontana neighborhood. These modern residences offer open living spaces, contemporary kitchens, flexible bedroom options, and convenient access to shopping, recreation, and major commuter routes. Community amenities may include a pool and outdoor gathering areas.',
  array[
    'Newer systems and finishes vs. older inland resale that may need credits after inspection.',
    'Townhome living with shared amenities — trade some privacy for a lower entry than many detached homes nearby.',
    'Confirm HOA and any special taxes with SoCal’s New Homes before you treat the headline price as the full monthly.'
  ],
  'Ask SoCal’s New Homes for availability, incentives, and a private tour. Prices and availability are based on currently published information and can change without notice.',
  'Typically ~$280–$400+/mo — confirm current',
  'CFD/Mello-Roos common — confirm parcel',
  'Varies — often changes monthly',
  '',
  '',
  '{}',
  '',
  1,
  true
),
(
  'ontario-area-townhomes',
  'New Ontario Townhomes',
  'Ontario Area',
  510000,
  null,
  '2–4',
  '2–2.5',
  '1,000–1,600',
  'Modern townhomes · up to 2-car garage',
  'A fresh collection of thoughtfully designed townhomes in a well-connected Ontario neighborhood. Buyers can choose from several efficient floor plans featuring modern finishes, comfortable gathering spaces, and low-maintenance living. Select homes may be available for quicker move-in.',
  array[
    'New systems and warranties vs. older Ontario-area resale that can hide deferred maintenance.',
    'Attached product usually means HOA — bake dues into the monthly before you fall in love with a plan.',
    'Resale nearby may negotiate differently on repairs and credits — run both paths with the same payment target.'
  ],
  'Ask SoCal’s New Homes about current homes, financing opportunities, and upcoming releases. Prices and availability can change without notice.',
  'Often mid-$100s to low-$400s/mo — confirm',
  'Mello-Roos common; often several $K/yr — confirm parcel',
  'Varies — often changes monthly',
  '',
  '',
  '{}',
  '',
  2,
  true
),
(
  'jurupa-valley-townhomes',
  'New Jurupa Valley Townhomes',
  'Jurupa Valley Area',
  510000,
  null,
  '3–4',
  '2.5',
  '1,500–1,600',
  'Two-story townhomes · attached 2-car garage',
  'Newly built townhomes offering modern comfort in a growing Inland Empire neighborhood. Open-concept interiors, stylish kitchens, flexible living space, and attached garages make these homes a strong option for first-time buyers, growing households, or anyone seeking a low-maintenance new home.',
  array[
    'Builder-fresh systems vs. established Jurupa Valley resale that often needs inspection negotiation.',
    'Townhome living with HOA — compare privacy and yard needs against a freestanding resale.',
    'Verify special taxes and HOA with SoCal’s New Homes before you treat the advertised band as the full monthly story.'
  ],
  'Ask SoCal’s New Homes for private details, available homes, and builder incentives. Published figures can change without notice.',
  'Typically high-$300s/mo — confirm current',
  'CFD often ~$1,000+/yr — confirm parcel',
  'Varies — often changes monthly',
  '',
  '',
  '{}',
  '',
  3,
  true
),
(
  'south-corona-homes',
  'Spacious New Corona Homes',
  'South Corona / Temescal Valley Area',
  775000,
  null,
  '3–5',
  '≈2.5–5.5',
  '2,600–4,000+',
  'Detached single-family · 2-car garage',
  'An exciting collection of spacious new single-family homes surrounded by the natural scenery of the South Corona area. The available designs include expansive gathering spaces, flexible rooms, modern kitchens, and select single-story opportunities. Convenient freeway access connects residents with employment centers, shopping, dining, and outdoor recreation.',
  array[
    'More square footage and newer systems vs. established Corona-area resale with mature landscaping and street feel.',
    'New-build talks often focus on upgrades and closing credits; resale focuses on price and repairs.',
    'Model the full monthly — taxes, insurance, and any HOA — with SoCal’s New Homes before you choose new vs. a renovated resale.'
  ],
  'Ask SoCal’s New Homes about floor plans, upcoming releases, and private appointment availability. Prices and availability can change without notice.',
  'Often ~$200–$380/mo — confirm current',
  'Mello-Roos common; often ~$150–$300+/mo equiv. — confirm homesite',
  'Varies — often changes monthly',
  '',
  '',
  '{}',
  '',
  4,
  true
),
(
  'jurupa-valley-new-homes',
  'New Homes in Jurupa Valley',
  'Jurupa Valley',
  400000,
  890000,
  '1–4',
  '1–3',
  '≈850–2,900',
  'Attached & single-family · garage options',
  'A master-planned collection of newly built homes in Jurupa Valley — from efficient attached plans to roomier single-family layouts. Expect modern finishes, flexible bedroom counts, community amenities, and quick freeway access for workdays and weekend trips across the Inland Empire.',
  array[
    'Brand-new systems and warranties vs. established Jurupa Valley resale that often needs inspection credits.',
    'Attached and detached options in one community — match privacy and yard needs against older freestanding stock nearby.',
    'Model the full monthly with SoCal’s New Homes (taxes, insurance, HOA, any special assessments) before you pick new vs. renovated resale.'
  ],
  'Contact SoCal’s New Homes for availability, floor plans, incentives, and a private tour. Prices and availability are based on currently published information and can change without notice.',
  'Roughly mid-$200s to high-$300s/mo by product — confirm',
  'CFD/Mello-Roos applies — confirm with us',
  'Varies — often changes monthly',
  '',
  '',
  '{}',
  '',
  5,
  true
),
(
  'verdemont-estates',
  'New San Bernardino ADU Homes',
  'Verdemont, San Bernardino',
  1395000,
  null,
  '5–7',
  '4.5–6.5',
  '3,200–4,700+',
  'Single-story · 1-acre · ADU',
  'New single-story estate homes on one-acre lots in Verdemont, San Bernardino. Multi-generational plans with attached ADU space and optional detached ADUs — mountain views, room to breathe, and quick access to the I-15 and I-215.',
  array[
    'Acre-lot new construction with ADU flexibility vs. San Bernardino resale that rarely offers this much land.',
    'Brand-new single-story systems vs. older hillside homes that often need credits and updates.',
    'Model the full monthly with SoCal’s New Homes before treating the headline price as the whole story.'
  ],
  'Ask SoCal’s New Homes for availability, incentives, and a private tour. Prices and availability are based on currently published information and can change without notice.',
  'Typically none or minimal on estate lots — confirm current',
  'Special taxes may apply — confirm parcel',
  'Varies — often changes monthly',
  '',
  '',
  '{}',
  '',
  6,
  true
)
on conflict (slug) do update set
  title = excluded.title,
  area = excluded.area,
  from_price = excluded.from_price,
  price_high = excluded.price_high,
  beds = excluded.beds,
  baths = excluded.baths,
  sqft = excluded.sqft,
  style = excluded.style,
  blurb = excluded.blurb,
  compare_to_resale = excluded.compare_to_resale,
  why_buyers = excluded.why_buyers,
  hoa = excluded.hoa,
  special_assessments = excluded.special_assessments,
  incentives = excluded.incentives,
  verified_date = excluded.verified_date,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

-- Retire prior geo-guess / builder-named slugs if they still exist.
delete from public.showcase_homes
where slug in (
  'jurupa-riverside-new-homes',
  'eastvale-area-new-homes',
  'dahlia-dr-horton-fontana',
  'bloom-brookfield-ontario',
  'serrano-oaks-dr-horton',
  'solara-trumark'
);
