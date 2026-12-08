# Audit and plan (December 2026)

## Do this first on your live Supabase project
1. Run `supabase/migrations/002_security_and_provenance_fixes.sql` (after `schema.sql` and `001`).
2. If `001` had been applied in some edited form, check `select email, role from profiles where role <> 'public';` for accounts you did not promote.
3. In Table Editor, confirm no public table shows "RLS disabled" apart from PostGIS's `spatial_ref_sys`.
4. If Twilio credentials were ever set on a deployed copy, check Twilio's message log and rotate the token: the old alert endpoint accepted anonymous requests.

## Found and fixed
| Problem | How it was confirmed | Fix |
|---|---|---|
| Original tables had no RLS: patient logs and phone numbers readable, stock editable, with the public key | Local Postgres | Staff-only policies (002) |
| Any signed-in user could make themselves admin | Local Postgres | Column-level update grant (002) |
| Migration 001 failed (`USING` on an INSERT policy) | Local Postgres | Changed to `WITH CHECK` |
| Anonymous SMS sending, signed as Ghana Health Service | Code review | Staff-only, neutral wording |
| `next build` failed with type errors | Build | Database types and input validation |
| ML service read data from the wrong folder | Running it | One shared path |
| Forecast ignored the trained model, added random noise, defaulted R² to 0.94 | Running it | Backtested forecaster |
| Evaluation split by region, not time (test set was 4 regions across all years) | Reproducing the split | Rolling-origin backtest |
| Invented figures shown when services failed, including a "parasitized" diagnosis | Code review | Errors shown instead |
| Anomaly and environment APIs returned the wrong shape, so the page showed none | Code and run | Return the array |
| Synthetic data attributed to GHS and CHIRPS; "WHO & UNICEF Data Integrated" | Code review | Relabelled |
| Seeded "2021 census" regional populations were wrong | Compared with published table | Corrected in 002; verify against GSS |
| WHO adapter wrote estimates into reported-case columns and generated made-up "WHO" values | Code review | Blocked and removed |

## Behaviour changes to expect
- Cases, alerts, patients, stock and interventions pages require a staff sign-in at `/login`.
- Risk screening and blood smear pages are kept but removed from the menu and home page (assumption: set aside, not deleted).
- SMS button, age filter, demographic chart and static recommendations are gone from the dashboard: they used hard-coded content.
- The forecast horizon is now 1 to 12 months.

## Still open
- Next.js 14.2.35 still has published advisories; moving to 16 is a major upgrade.
- FastAPI has no API key check. Keep it private.
- No route or component tests yet. Database queries were not tested against a real Supabase API.
- Anomaly z-scores use only 3 baseline years, so they are noisy.
- The region summary still reads the CSV and uses unvalidated risk thresholds and generator populations.
- `schema.sql` seeds invented case reports, clinician names and stock records.
- WHO indicator codes in the adapter are unverified.

## Plan
1. **Sign-in and roles:** built (`/login`, middleware, `/admin`). Still to check against your real Supabase project. No password reset yet.
2. **Schema:** districts, facilities, indicators, population observations, datasets, model metrics; region IDs instead of names; storage buckets.
3. **Real data:** WHO GHO (estimates stored separately), CHIRPS, ERA5, GSS population; each with a `data_imports` record. GHS/DHIS2 only through authorised exports.
4. **Pipeline and ML:** load into Supabase, serve from it, store `model_runs` and `predictions`.
5. **Pages:** overview, trends, map (needs boundary GeoJSON), environment, data quality, admin.
6. **Hardening:** Next.js upgrade, API and component tests, remaining docs.
