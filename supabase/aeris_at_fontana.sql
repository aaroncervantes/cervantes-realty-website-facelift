-- Adds the Aeris at Fontana showcase card without touching any other community.
-- Use this instead of Admin "Import seed" or showcase_homes.sql on a live database:
-- both of those overwrite every seeded row, and would add a second San Bernardino
-- card because that community's live slug differs from the seed slug.
--
-- Needs supabase/mortgage_financials.sql to have run (adds the financials column).
-- sort_order 0 puts the card first, so it also shows in the homepage's top three;
-- use 7 to list it last and leave the homepage as it is.
-- Safe to re-run: an existing row, including its photos, is left alone.
-- Undo: delete from public.showcase_homes where slug = 'aeris-at-fontana';

insert into public.showcase_homes (
  slug, title, area, from_price, price_high, beds, baths, sqft, style, blurb,
  compare_to_resale, why_buyers, hoa, special_assessments, incentives,
  verified_date, image, gallery, video_url, sort_order, is_published, financials
) values (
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
  true,
  '{
    "version": 1,
    "county": "san_bernardino",
    "propertyType": "single_family",
    "hoa": {
      "coverage": "none",
      "items": [],
      "source": "Builder community page",
      "checkedAt": "2026-12-30"
    },
    "assessments": {
      "coverage": "listed",
      "items": [
        {
          "id": "cfd-110m",
          "label": "CFD No. 110M",
          "kind": "cfd",
          "annualAmount": 987.36,
          "status": "verified",
          "source": "City of Fontana Resolution 2026-057, Exhibit A (FY 2026-27 rate per parcel)",
          "checkedAt": "2026-12-30",
          "expiresAt": "2027-06-30"
        }
      ]
    }
  }'::jsonb
)
on conflict (slug) do nothing;
