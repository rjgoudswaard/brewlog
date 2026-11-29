-- Brewlog update 003: recipes
-- One shared recipe per bean + brew method ("this is how we make it").
-- Paste into Supabase → SQL Editor → New query, and press Run. Safe to run more than once.

create table if not exists public.recipes (
  id          uuid primary key default gen_random_uuid(),
  bean_id     uuid not null references public.beans (id) on delete cascade,
  method_id   uuid not null references public.methods (id) on delete cascade,
  dose_g      numeric(5, 1),
  water_g     numeric(6, 1),
  grind       text,
  temp_c      numeric(4, 1),
  time_s      integer,
  notes       text,             -- a tip, e.g. "stir after the bloom"
  brew_id     uuid references public.brews (id) on delete set null,  -- the brew it came from
  updated_by  text default (auth.jwt() ->> 'email'),
  updated_at  timestamptz not null default now(),
  unique (bean_id, method_id)
);
alter table public.recipes enable row level security;

revoke all on public.recipes from anon;

drop policy if exists "maatjes manage recipes" on public.recipes;
create policy "maatjes manage recipes" on public.recipes
  for all to authenticated using (public.is_maatje()) with check (public.is_maatje());
