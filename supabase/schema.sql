-- Brewlog database setup
-- After running this file, also run 002_photos_maatjes.sql (and any later numbered files).
-- Paste this whole file into Supabase → SQL Editor → New query, and press Run.
-- It is safe to run again: it only creates what is missing and refreshes the rules.
--
-- Security model:
--   * Every table has Row Level Security (RLS) turned on.
--   * Only logged-in users whose email is listed in `members` can read or write anything.
--   * The public (anon) role gets no access at all.

-- ---------------------------------------------------------------------------
-- Members: the people allowed to use the app
-- ---------------------------------------------------------------------------
create table if not exists public.members (
  email        text primary key,
  display_name text not null
);
alter table public.members enable row level security;

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.members
    where lower(email) = lower(auth.jwt() ->> 'email')
  );
$$;
revoke execute on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

-- ---------------------------------------------------------------------------
-- Brew methods (espresso machine, pour-over, ...)
-- ---------------------------------------------------------------------------
create table if not exists public.methods (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  -- 'espresso' → the second weight is the drink yield; otherwise it is water.
  kind       text not null default 'filter' check (kind in ('espresso', 'filter')),
  sort_order int  not null default 100,
  created_at timestamptz not null default now()
);
alter table public.methods enable row level security;

-- ---------------------------------------------------------------------------
-- Coffee beans
-- ---------------------------------------------------------------------------
create table if not exists public.beans (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  roaster     text,
  origin      text,
  process     text,
  roast_level text,
  notes       text,
  archived    boolean not null default false,
  created_by  text default (auth.jwt() ->> 'email'),
  created_at  timestamptz not null default now()
);
alter table public.beans enable row level security;

-- ---------------------------------------------------------------------------
-- Brews: one row per coffee made
-- ---------------------------------------------------------------------------
create table if not exists public.brews (
  id         uuid primary key default gen_random_uuid(),
  bean_id    uuid not null references public.beans (id) on delete cascade,
  method_id  uuid not null references public.methods (id) on delete restrict,
  brewed_at  timestamptz not null default now(),
  brewed_by  text not null default (auth.jwt() ->> 'email'),
  dose_g     numeric(5, 1),   -- grams of coffee
  water_g    numeric(6, 1),   -- grams of water (filter) or drink yield (espresso)
  grind      text,            -- grinder setting, free text ("12", "medium-fine")
  temp_c     numeric(4, 1),
  time_s     integer,
  rating     smallint check (rating between 1 and 5),
  notes      text,
  created_at timestamptz not null default now()
);
alter table public.brews enable row level security;
create index if not exists brews_bean_id_idx   on public.brews (bean_id);
create index if not exists brews_method_id_idx on public.brews (method_id);
create index if not exists brews_brewed_at_idx on public.brews (brewed_at desc);

-- ---------------------------------------------------------------------------
-- Access rules
-- ---------------------------------------------------------------------------
revoke all on public.members, public.methods, public.beans, public.brews from anon;

drop policy if exists "members can read members" on public.members;
create policy "members can read members" on public.members
  for select to authenticated using (public.is_member());

drop policy if exists "members manage methods" on public.methods;
create policy "members manage methods" on public.methods
  for all to authenticated using (public.is_member()) with check (public.is_member());

drop policy if exists "members manage beans" on public.beans;
create policy "members manage beans" on public.beans
  for all to authenticated using (public.is_member()) with check (public.is_member());

drop policy if exists "members manage brews" on public.brews;
create policy "members manage brews" on public.brews
  for all to authenticated using (public.is_member()) with check (public.is_member());

-- ---------------------------------------------------------------------------
-- Starter brew methods (rename or add more later in the app's database)
-- ---------------------------------------------------------------------------
insert into public.methods (name, kind, sort_order) values
  ('Espresso machine', 'espresso', 10),
  ('Pour-over',        'filter',   20),
  ('AeroPress',        'filter',   30),
  ('French press',     'filter',   40),
  ('Moka pot',         'filter',   50)
on conflict (name) do nothing;
