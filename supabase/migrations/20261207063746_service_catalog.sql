create type public.professional_status as enum ('draft','active','paused','suspended');
create type public.professional_plan as enum ('free','basic','pro');
create type public.service_pricing_type as enum ('fixed','hour','day','job');

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.service_categories(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z][a-z0-9_]*$'),
  name text not null check (length(trim(name)) between 2 and 80),
  icon text not null default 'briefcase-business',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  show_on_home boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parent_id is null or parent_id <> id)
);
create index service_categories_parent_sort on public.service_categories(parent_id,sort_order);
create trigger service_categories_updated_at before update on public.service_categories
for each row execute function public.set_updated_at();
alter table public.service_categories enable row level security;
create policy service_categories_anon_read on public.service_categories for select to anon using (is_active);
create policy service_categories_authenticated_read on public.service_categories for select to authenticated using (is_active);
revoke all on public.service_categories from anon,authenticated;
grant select on public.service_categories to anon,authenticated;

create table public.professional_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete restrict,
  display_name text not null check (length(trim(display_name)) between 2 and 100),
  slug text not null unique check (slug ~ '^[a-z][a-z0-9-]*$'),
  bio text not null default '' check (length(bio) <= 4000),
  years_experience smallint not null default 0 check (years_experience between 0 and 80),
  city_id uuid not null references public.cities(id) on delete restrict,
  base_area_id uuid not null,
  service_radius_km smallint not null default 10 check (service_radius_km between 2 and 30),
  home_service boolean not null default true,
  workshop_public_address text,
  starting_price_kobo bigint not null default 0 check (starting_price_kobo >= 0),
  pricing_type public.service_pricing_type not null default 'job',
  plan public.professional_plan not null default 'free',
  status public.professional_status not null default 'draft',
  rating_avg numeric(3,2) not null default 0 check (rating_avg between 0 and 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  integrity_score smallint not null default 50 check (integrity_score between 0 and 100),
  completed_jobs integer not null default 0 check (completed_jobs >= 0),
  response_rate numeric(5,2) not null default 0 check (response_rate between 0 and 100),
  median_response_minutes integer check (median_response_minutes >= 0),
  repeat_customer_rate numeric(5,2) not null default 0 check (repeat_customer_rate between 0 and 100),
  cancellation_rate numeric(5,2) not null default 0 check (cancellation_rate between 0 and 100),
  search_vector tsvector generated always as
    (to_tsvector('english'::regconfig, coalesce(display_name,'') || ' ' || coalesce(bio,''))) stored,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint professional_area_city_fk foreign key(base_area_id,city_id)
    references public.areas(id,city_id) on delete restrict
);
create index professional_profiles_city_status on public.professional_profiles(city_id,status,created_at desc);
create index professional_profiles_base_area on public.professional_profiles(base_area_id);
create index professional_profiles_name_trgm on public.professional_profiles
  using gin(display_name extensions.gin_trgm_ops);
create index professional_profiles_search_gin on public.professional_profiles using gin(search_vector);
create trigger professional_profiles_updated_at before update on public.professional_profiles
for each row execute function public.set_updated_at();
alter table public.professional_profiles enable row level security;
create policy professional_profiles_anon_read on public.professional_profiles for select to anon
using (status='active' and deleted_at is null);
create policy professional_profiles_authenticated_read on public.professional_profiles for select to authenticated
using ((status='active' and deleted_at is null) or owner_id=(select auth.uid()));
create policy professional_profiles_owner_insert on public.professional_profiles for insert to authenticated
with check (owner_id=(select auth.uid()) and status='draft' and plan='free'
  and rating_avg=0 and rating_count=0 and integrity_score=50 and completed_jobs=0
  and response_rate=0 and median_response_minutes is null and repeat_customer_rate=0
  and cancellation_rate=0);
create policy professional_profiles_owner_update on public.professional_profiles for update to authenticated
using (owner_id=(select auth.uid()) and status in ('draft','active','paused') and deleted_at is null)
with check (owner_id=(select auth.uid()) and deleted_at is null);
revoke all on public.professional_profiles from anon,authenticated;
grant select on public.professional_profiles to anon,authenticated;
grant insert(owner_id,display_name,slug,bio,years_experience,city_id,base_area_id,
  service_radius_km,home_service,workshop_public_address,starting_price_kobo,pricing_type)
  on public.professional_profiles to authenticated;
grant update(display_name,slug,bio,years_experience,city_id,base_area_id,
  service_radius_km,home_service,workshop_public_address,starting_price_kobo,pricing_type)
  on public.professional_profiles to authenticated;

create table public.professional_private (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null unique references public.professional_profiles(id) on delete restrict,
  base_point extensions.geography(Point,4326),
  phone text check (phone is null or phone ~ '^\+234[789][01][0-9]{8}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index professional_private_base_point_gist on public.professional_private using gist(base_point);
create trigger professional_private_updated_at before update on public.professional_private
for each row execute function public.set_updated_at();
alter table public.professional_private enable row level security;
create policy professional_private_owner_read on public.professional_private for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
create policy professional_private_owner_insert on public.professional_private for insert to authenticated
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
create policy professional_private_owner_update on public.professional_private for update to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())))
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.professional_private from anon,authenticated;
grant select on public.professional_private to authenticated;
grant insert(professional_id,base_point,phone) on public.professional_private to authenticated;
grant update(base_point,phone) on public.professional_private to authenticated;

create function public.read_professional_private(p_professional_id uuid,p_reason text)
returns table(base_point extensions.geography(Point,4326),phone text)
language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not (app_private.has_staff_role('verification') or
    app_private.has_staff_role('support') or app_private.has_staff_role('admin') or
    app_private.has_staff_role('super_admin')) then
    raise exception 'authorised staff required' using errcode='42501'; end if;
  if length(trim(coalesce(p_reason,'')))<10 then raise exception 'audit reason required' using errcode='22023'; end if;
  select pp.id into v_id from public.professional_private pp where pp.professional_id=p_professional_id;
  if v_id is null then raise exception 'private profile not found' using errcode='P0002'; end if;
  perform public.log_audit('professional_private.read','professional_private',v_id,null,null,p_reason);
  return query select pp.base_point,pp.phone from public.professional_private pp where pp.id=v_id;
end;
$$;
revoke all on function public.read_professional_private(uuid,text) from public,anon;
grant execute on function public.read_professional_private(uuid,text) to authenticated;

create table public.professional_categories (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  category_id uuid not null references public.service_categories(id) on delete restrict,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(professional_id,category_id)
);
create unique index professional_categories_one_primary on public.professional_categories(professional_id) where is_primary;
create index professional_categories_category on public.professional_categories(category_id,professional_id);
create trigger professional_categories_updated_at before update on public.professional_categories
for each row execute function public.set_updated_at();
create function app_private.limit_professional_categories() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.professional_profiles where id=new.professional_id for update;
  if (select count(*) from public.professional_categories
      where professional_id=new.professional_id and (tg_op='INSERT' or id<>new.id))>=3 then
    raise exception 'maximum three categories' using errcode='23514'; end if;
  return new;
end;
$$;
revoke all on function app_private.limit_professional_categories() from public,anon,authenticated;
create trigger professional_categories_limit before insert or update of professional_id on public.professional_categories
for each row execute function app_private.limit_professional_categories();
alter table public.professional_categories enable row level security;
create policy professional_categories_anon_read on public.professional_categories for select to anon
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.status='active' and p.deleted_at is null));
create policy professional_categories_authenticated_read on public.professional_categories for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and
  ((p.status='active' and p.deleted_at is null) or p.owner_id=(select auth.uid()))));
create policy professional_categories_owner_insert on public.professional_categories for insert to authenticated
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
create policy professional_categories_owner_delete on public.professional_categories for delete to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.professional_categories from anon,authenticated;
grant select on public.professional_categories to anon,authenticated;
grant insert(professional_id,category_id,is_primary),delete on public.professional_categories to authenticated;

create table public.professional_services (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  name text not null check(length(trim(name)) between 2 and 100),
  description text not null default '',
  price_kobo bigint not null check(price_kobo>=0),
  pricing_type public.service_pricing_type not null,
  duration_minutes integer check(duration_minutes>0),
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index professional_services_owner_active on public.professional_services(professional_id,is_active) where deleted_at is null;
create trigger professional_services_updated_at before update on public.professional_services
for each row execute function public.set_updated_at();
alter table public.professional_services enable row level security;
create policy professional_services_anon_read on public.professional_services for select to anon
using (is_active and deleted_at is null and exists(select 1 from public.professional_profiles p where p.id=professional_id and p.status='active'));
create policy professional_services_authenticated_read on public.professional_services for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and
  (p.owner_id=(select auth.uid()) or (p.status='active' and is_active and deleted_at is null))));
create policy professional_services_owner_insert on public.professional_services for insert to authenticated
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
create policy professional_services_owner_update on public.professional_services for update to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())))
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.professional_services from anon,authenticated;
grant select on public.professional_services to anon,authenticated;
grant insert(professional_id,name,description,price_kobo,pricing_type,duration_minutes,is_active)
  on public.professional_services to authenticated;
grant update(name,description,price_kobo,pricing_type,duration_minutes,is_active,deleted_at)
  on public.professional_services to authenticated;

create table public.service_packages (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  name text not null check(length(trim(name)) between 2 and 100),
  description text not null default '',
  price_kobo bigint not null check(price_kobo>=0),
  includes text[] not null default '{}',
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index service_packages_professional_active on public.service_packages(professional_id,is_active) where deleted_at is null;
create trigger service_packages_updated_at before update on public.service_packages
for each row execute function public.set_updated_at();
alter table public.service_packages enable row level security;
create policy service_packages_anon_read on public.service_packages for select to anon
using (is_active and deleted_at is null and exists(select 1 from public.professional_profiles p where p.id=professional_id and p.status='active'));
create policy service_packages_authenticated_read on public.service_packages for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and
  (p.owner_id=(select auth.uid()) or (p.status='active' and is_active and deleted_at is null))));
create policy service_packages_owner_insert on public.service_packages for insert to authenticated
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid()) and p.plan='pro'));
create policy service_packages_owner_update on public.service_packages for update to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid()) and p.plan='pro'))
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid()) and p.plan='pro'));
revoke all on public.service_packages from anon,authenticated;
grant select on public.service_packages to anon,authenticated;
grant insert(professional_id,name,description,price_kobo,includes,is_active) on public.service_packages to authenticated;
grant update(name,description,price_kobo,includes,is_active,deleted_at) on public.service_packages to authenticated;

create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  weekday smallint not null check(weekday between 0 and 6),
  start_local time not null,
  end_local time not null,
  timezone text not null default 'Africa/Lagos',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check(end_local>start_local),
  unique(professional_id,weekday,start_local)
);
create index availability_rules_professional_day on public.availability_rules(professional_id,weekday);
create trigger availability_rules_updated_at before update on public.availability_rules
for each row execute function public.set_updated_at();
alter table public.availability_rules enable row level security;
create policy availability_rules_anon_read on public.availability_rules for select to anon
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.status='active'));
create policy availability_rules_authenticated_read on public.availability_rules for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and
  (p.owner_id=(select auth.uid()) or p.status='active')));
create policy availability_rules_owner_insert on public.availability_rules for insert to authenticated
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
create policy availability_rules_owner_update on public.availability_rules for update to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())))
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
create policy availability_rules_owner_delete on public.availability_rules for delete to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.availability_rules from anon,authenticated;
grant select on public.availability_rules to anon,authenticated;
grant insert(professional_id,weekday,start_local,end_local,timezone),
  update(weekday,start_local,end_local,timezone),delete on public.availability_rules to authenticated;

create table public.availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  slot tstzrange not null check(not isempty(slot)),
  available boolean not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index availability_exceptions_professional on public.availability_exceptions(professional_id);
create index availability_exceptions_slot_gist on public.availability_exceptions using gist(slot);
create trigger availability_exceptions_updated_at before update on public.availability_exceptions
for each row execute function public.set_updated_at();
alter table public.availability_exceptions enable row level security;
create policy availability_exceptions_anon_read on public.availability_exceptions for select to anon
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.status='active'));
create policy availability_exceptions_authenticated_read on public.availability_exceptions for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and
  (p.owner_id=(select auth.uid()) or p.status='active')));
create policy availability_exceptions_owner_insert on public.availability_exceptions for insert to authenticated
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
create policy availability_exceptions_owner_update on public.availability_exceptions for update to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())))
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
create policy availability_exceptions_owner_delete on public.availability_exceptions for delete to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.availability_exceptions from anon,authenticated;
grant select on public.availability_exceptions to anon,authenticated;
grant insert(professional_id,slot,available,note),update(slot,available,note),delete
  on public.availability_exceptions to authenticated;

create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  storage_path text not null unique,
  caption text not null default '',
  sort_order integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index portfolio_items_professional_sort on public.portfolio_items(professional_id,sort_order) where deleted_at is null;
create trigger portfolio_items_updated_at before update on public.portfolio_items
for each row execute function public.set_updated_at();
alter table public.portfolio_items enable row level security;
create policy portfolio_items_anon_read on public.portfolio_items for select to anon
using (deleted_at is null and exists(select 1 from public.professional_profiles p where p.id=professional_id and p.status='active'));
create policy portfolio_items_authenticated_read on public.portfolio_items for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and
  (p.owner_id=(select auth.uid()) or (p.status='active' and deleted_at is null))));
create policy portfolio_items_owner_insert on public.portfolio_items for insert to authenticated
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
create policy portfolio_items_owner_update on public.portfolio_items for update to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())))
with check (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.portfolio_items from anon,authenticated;
grant select on public.portfolio_items to anon,authenticated;
grant insert(professional_id,storage_path,caption,sort_order) on public.portfolio_items to authenticated;
grant update(caption,sort_order,deleted_at) on public.portfolio_items to authenticated;

insert into public.service_categories(slug,name,sort_order,show_on_home) values
('electrician','Electrician',1,true),('plumber','Plumber',2,true),
('carpenter','Carpenter',3,true),('cleaner','Cleaner',4,true),
('painter','Painter',5,true),('makeup_artist','Makeup artist',6,true),
('photographer','Photographer',7,true),('tailor','Tailor',8,true),
('tiler','Tiler',9,false),('ac_technician','AC technician',10,false),
('generator_repair','Generator repair',11,false),('caterer','Caterer',12,false),
('hairstylist','Hairstylist',13,false),('welder','Welder',14,false),
('mover','Mover',15,false),('event_planner','Event planner',16,false)
on conflict(slug) do nothing;
