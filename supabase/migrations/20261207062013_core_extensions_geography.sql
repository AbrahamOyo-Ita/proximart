-- Core extensions and the two public discovery geographies.
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create schema if not exists pgmq;
create extension if not exists pgmq with schema pgmq;
create extension if not exists pg_cron with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z][a-z0-9-]*$'),
  name text not null check (length(trim(name)) between 2 and 80),
  state text not null,
  state_code char(2) not null,
  timezone text not null default 'Africa/Lagos',
  centroid extensions.geography(Point, 4326) not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cities_centroid_gist on public.cities using gist (centroid);
create index cities_active_sort on public.cities (sort_order, name) where is_active;
create trigger cities_updated_at before update on public.cities
for each row execute function public.set_updated_at();
alter table public.cities enable row level security;
create policy cities_anon_read on public.cities for select to anon using (is_active);
create policy cities_authenticated_read on public.cities for select to authenticated using (is_active);
revoke all on public.cities from anon, authenticated;
grant select on public.cities to anon, authenticated;

create table public.areas (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on delete restrict,
  slug text not null check (slug ~ '^[a-z][a-z0-9-]*$'),
  name text not null check (length(trim(name)) between 2 and 80),
  blurb text,
  centroid extensions.geography(Point, 4326) not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (city_id, slug),
  unique (id, city_id)
);
create index areas_centroid_gist on public.areas using gist (centroid);
create index areas_city_active_sort on public.areas (city_id, sort_order, name) where is_active;
create trigger areas_updated_at before update on public.areas
for each row execute function public.set_updated_at();
alter table public.areas enable row level security;
create policy areas_anon_read on public.areas for select to anon
using (is_active and exists (select 1 from public.cities c where c.id = city_id and c.is_active));
create policy areas_authenticated_read on public.areas for select to authenticated
using (is_active and exists (select 1 from public.cities c where c.id = city_id and c.is_active));
revoke all on public.areas from anon, authenticated;
grant select on public.areas to anon, authenticated;
