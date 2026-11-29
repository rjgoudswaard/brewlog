-- Brewlog update 002: maatjes + photos
-- Paste into Supabase → SQL Editor → New query, and press Run. Safe to run more than once.

-- 1. Rename members → maatjes ------------------------------------------------
do $$
begin
  if to_regclass('public.members') is not null and to_regclass('public.maatjes') is null then
    alter table public.members rename to maatjes;
  end if;
end $$;

create table if not exists public.maatjes (
  email        text primary key,
  display_name text not null
);
alter table public.maatjes enable row level security;

create or replace function public.is_maatje()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.maatjes
    where lower(email) = lower(auth.jwt() ->> 'email')
  );
$$;
revoke execute on function public.is_maatje() from public, anon;
grant execute on function public.is_maatje() to authenticated;

-- Re-create the access rules on top of is_maatje()
drop policy if exists "members can read members" on public.maatjes;
drop policy if exists "maatjes can read maatjes" on public.maatjes;
create policy "maatjes can read maatjes" on public.maatjes
  for select to authenticated using (public.is_maatje());

drop policy if exists "members manage methods" on public.methods;
drop policy if exists "maatjes manage methods" on public.methods;
create policy "maatjes manage methods" on public.methods
  for all to authenticated using (public.is_maatje()) with check (public.is_maatje());

drop policy if exists "members manage beans" on public.beans;
drop policy if exists "maatjes manage beans" on public.beans;
create policy "maatjes manage beans" on public.beans
  for all to authenticated using (public.is_maatje()) with check (public.is_maatje());

drop policy if exists "members manage brews" on public.brews;
drop policy if exists "maatjes manage brews" on public.brews;
create policy "maatjes manage brews" on public.brews
  for all to authenticated using (public.is_maatje()) with check (public.is_maatje());

drop function if exists public.is_member();
revoke all on public.maatjes from anon;

-- 2. Photos -------------------------------------------------------------------
alter table public.beans add column if not exists photo_path text;
alter table public.brews add column if not exists photo_path text;

-- Private bucket: photos are only reachable through short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

drop policy if exists "maatjes read photos" on storage.objects;
create policy "maatjes read photos" on storage.objects
  for select to authenticated using (bucket_id = 'photos' and public.is_maatje());

drop policy if exists "maatjes add photos" on storage.objects;
create policy "maatjes add photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos' and public.is_maatje());

drop policy if exists "maatjes change photos" on storage.objects;
create policy "maatjes change photos" on storage.objects
  for update to authenticated using (bucket_id = 'photos' and public.is_maatje());

drop policy if exists "maatjes delete photos" on storage.objects;
create policy "maatjes delete photos" on storage.objects
  for delete to authenticated using (bucket_id = 'photos' and public.is_maatje());
