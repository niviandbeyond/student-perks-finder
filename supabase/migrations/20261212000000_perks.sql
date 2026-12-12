-- Student Perk Finder: regions, universities and perks.
-- Public can read; only the service role (server-side scripts) can write. RLS has no write policies on purpose.

create table if not exists public.regions (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  country char(2) not null,
  timezone text not null
);

create table if not exists public.universities (
  region_id text not null references public.regions (id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  short_name text not null,
  website text not null check (website like 'https://%'),
  primary key (region_id, id)
);

create table if not exists public.perks (
  region_id text not null references public.regions (id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  category text not null check (category in ('transport', 'food', 'tech', 'study', 'health', 'money', 'work')),
  -- null means every university in the region
  universities text[],
  audience text not null check (audience in ('everyone', 'domestic', 'international')),
  description text not null,
  how_to_get text[] not null,
  what_to_prepare text[] not null default '{}',
  watch_outs text[] not null default '{}',
  source_url text not null check (source_url like 'https://%'),
  source_name text not null,
  verified_on date not null,
  is_temporary boolean not null default false,
  ends_on date,
  status text not null check (status in ('active', 'needs-review', 'ended')),
  content_hash text,
  review_reason text check (review_reason in ('content-changed', 'source-broken', 'expired', 'source-unreadable')),
  updated_at timestamptz not null default now(),
  primary key (region_id, id)
);

create index if not exists perks_region_status on public.perks (region_id, status);

alter table public.regions enable row level security;
alter table public.universities enable row level security;
alter table public.perks enable row level security;

drop policy if exists "public read" on public.regions;
create policy "public read" on public.regions for select to anon, authenticated using (true);
drop policy if exists "public read" on public.universities;
create policy "public read" on public.universities for select to anon, authenticated using (true);
drop policy if exists "public read" on public.perks;
create policy "public read" on public.perks for select to anon, authenticated using (true);
