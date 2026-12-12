-- New Supabase projects don't grant table access to the API roles by default.
-- Read-only: no insert/update/delete grants, and RLS has only select policies.
grant select on public.regions, public.universities, public.perks to anon, authenticated;

-- Keep the curated order from git.
alter table public.perks add column if not exists sort_order integer not null default 0;
