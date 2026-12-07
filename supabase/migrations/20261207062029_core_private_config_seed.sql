-- Area names such as 8 Miles legitimately begin with a digit.
alter table public.areas drop constraint areas_slug_check;
alter table public.areas add constraint areas_slug_check
  check (slug ~ '^[a-z0-9][a-z0-9-]*$');

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  area_id uuid not null references public.areas(id) on delete restrict,
  label text not null check (length(trim(label)) between 1 and 50),
  line text not null check (length(trim(line)) between 5 and 240),
  landmark text,
  point extensions.geography(Point, 4326),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_owner_live on public.addresses(owner_id) where deleted_at is null;
create index addresses_point_gist on public.addresses using gist(point);
create trigger addresses_updated_at before update on public.addresses
for each row execute function public.set_updated_at();
create function app_private.limit_addresses() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Serialise inserts per owner, including concurrent requests.
  perform 1 from public.profiles where id = new.owner_id for update;
  if (select count(*) from public.addresses where owner_id = new.owner_id and deleted_at is null
      and (tg_op = 'INSERT' or id <> new.id)) >= 10 then
    raise exception 'address limit reached' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function app_private.limit_addresses() from public, anon, authenticated;
create trigger addresses_limit before insert or update of deleted_at, owner_id on public.addresses
for each row when (new.deleted_at is null) execute function app_private.limit_addresses();
alter table public.addresses enable row level security;
create policy addresses_owner_read on public.addresses for select to authenticated
using (owner_id = (select auth.uid()) and deleted_at is null);
create policy addresses_owner_insert on public.addresses for insert to authenticated
with check (owner_id = (select auth.uid()) and deleted_at is null);
create policy addresses_owner_update on public.addresses for update to authenticated
using (owner_id = (select auth.uid()) and deleted_at is null)
with check (owner_id = (select auth.uid()));
revoke all on public.addresses from anon, authenticated;
grant select on public.addresses to authenticated;
grant insert (owner_id, area_id, label, line, landmark, point) on public.addresses to authenticated;
grant update (area_id, label, line, landmark, point, deleted_at) on public.addresses to authenticated;

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  installation_id uuid not null unique,
  platform text not null check (platform in ('web','android','ios')),
  push_subscription jsonb,
  last_seen_at timestamptz not null default now(),
  trusted_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index devices_owner_seen on public.devices(owner_id, last_seen_at desc) where deleted_at is null;
create trigger devices_updated_at before update on public.devices
for each row execute function public.set_updated_at();
alter table public.devices enable row level security;
create policy devices_owner_read on public.devices for select to authenticated
using (owner_id = (select auth.uid()) and deleted_at is null);
create policy devices_owner_insert on public.devices for insert to authenticated
with check (owner_id = (select auth.uid()) and trusted_at is null and deleted_at is null);
create policy devices_owner_update on public.devices for update to authenticated
using (owner_id = (select auth.uid()) and deleted_at is null)
with check (owner_id = (select auth.uid()));
revoke all on public.devices from anon, authenticated;
grant select on public.devices to authenticated;
grant insert (owner_id, installation_id, platform, push_subscription) on public.devices to authenticated;
grant update (platform, push_subscription, last_seen_at, deleted_at) on public.devices to authenticated;

create table public.blocked_users (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles(id) on delete restrict,
  blocked_id uuid not null references public.profiles(id) on delete restrict,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (blocker_id <> blocked_id),
  unique (blocker_id, blocked_id)
);
create trigger blocked_users_updated_at before update on public.blocked_users
for each row execute function public.set_updated_at();
alter table public.blocked_users enable row level security;
create policy blocked_users_owner_read on public.blocked_users for select to authenticated
using (blocker_id = (select auth.uid()) and deleted_at is null);
create policy blocked_users_owner_insert on public.blocked_users for insert to authenticated
with check (blocker_id = (select auth.uid()) and deleted_at is null);
create policy blocked_users_owner_update on public.blocked_users for update to authenticated
using (blocker_id = (select auth.uid())) with check (blocker_id = (select auth.uid()));
revoke all on public.blocked_users from anon, authenticated;
grant select on public.blocked_users to authenticated;
grant insert (blocker_id, blocked_id) on public.blocked_users to authenticated;
grant update (deleted_at) on public.blocked_users to authenticated;

create function app_private.is_blocked(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocked_users b where b.deleted_at is null and
    ((b.blocker_id = p_a and b.blocked_id = p_b) or
     (b.blocker_id = p_b and b.blocked_id = p_a)));
$$;
revoke all on function app_private.is_blocked(uuid,uuid) from public, anon;
grant execute on function app_private.is_blocked(uuid,uuid) to authenticated;

create table public.feature_flags (
  id uuid primary key default gen_random_uuid(),
  key text not null check (key ~ '^[a-z][a-z0-9_]*$'),
  city_id uuid references public.cities(id) on delete restrict,
  enabled boolean not null default false,
  description text not null default '',
  updated_by uuid references public.profiles(id) on delete restrict,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index feature_flags_global_key on public.feature_flags(key) where city_id is null;
create unique index feature_flags_city_key on public.feature_flags(key, city_id) where city_id is not null;
create trigger feature_flags_updated_at before update on public.feature_flags
for each row execute function public.set_updated_at();
alter table public.feature_flags enable row level security;
create policy feature_flags_anon_read on public.feature_flags for select to anon using (is_public);
create policy feature_flags_authenticated_read on public.feature_flags for select to authenticated using (is_public);
revoke all on public.feature_flags from anon, authenticated;
grant select on public.feature_flags to anon, authenticated;

create table public.app_config (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_]*$'),
  value jsonb not null,
  version integer not null default 1 check (version > 0),
  is_public boolean not null default false,
  updated_by uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger app_config_updated_at before update on public.app_config
for each row execute function public.set_updated_at();
alter table public.app_config enable row level security;
create policy app_config_anon_read on public.app_config for select to anon using (is_public);
create policy app_config_authenticated_read on public.app_config for select to authenticated using (is_public);
revoke all on public.app_config from anon, authenticated;
grant select on public.app_config to anon, authenticated;

-- Staff writes are audited RPCs. City managers can change existing rows in their city.
create function public.save_city(p_id uuid, p_slug text, p_name text, p_state text,
  p_state_code char(2), p_lon double precision, p_lat double precision,
  p_sort_order integer, p_is_active boolean, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_before jsonb; v_after jsonb; v_id uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if length(trim(coalesce(p_reason,''))) < 10 then raise exception 'reason required' using errcode = '22023'; end if;
  if p_id is null then
    if not (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')) then
      raise exception 'admin required' using errcode = '42501'; end if;
    insert into public.cities(slug,name,state,state_code,centroid,sort_order,is_active)
    values (p_slug,p_name,p_state,p_state_code,
      extensions.st_setsrid(extensions.st_makepoint(p_lon,p_lat),4326)::extensions.geography,
      p_sort_order,p_is_active) returning id into v_id;
  else
    select to_jsonb(c) into v_before from public.cities c where c.id = p_id for update;
    if v_before is null then raise exception 'city not found' using errcode = 'P0002'; end if;
    if not app_private.staff_city_scope(p_id) then raise exception 'city scope denied' using errcode = '42501'; end if;
    update public.cities set slug=p_slug,name=p_name,state=p_state,state_code=p_state_code,
      centroid=extensions.st_setsrid(extensions.st_makepoint(p_lon,p_lat),4326)::extensions.geography,
      sort_order=p_sort_order,is_active=p_is_active where id=p_id returning id into v_id;
  end if;
  select to_jsonb(c) into v_after from public.cities c where c.id = v_id;
  perform public.log_audit('city.save','cities',v_id,v_before,v_after,p_reason);
  return v_id;
end;
$$;
revoke all on function public.save_city(uuid,text,text,text,char,double precision,double precision,integer,boolean,text) from public,anon;
grant execute on function public.save_city(uuid,text,text,text,char,double precision,double precision,integer,boolean,text) to authenticated;

create function public.save_area(p_id uuid, p_city_id uuid, p_slug text, p_name text,
  p_blurb text, p_lon double precision, p_lat double precision,
  p_sort_order integer, p_is_active boolean, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_before jsonb; v_after jsonb; v_id uuid; v_old_city uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if length(trim(coalesce(p_reason,''))) < 10 then raise exception 'reason required' using errcode = '22023'; end if;
  if not app_private.staff_city_scope(p_city_id) then raise exception 'city scope denied' using errcode = '42501'; end if;
  if p_id is null then
    insert into public.areas(city_id,slug,name,blurb,centroid,sort_order,is_active)
    values (p_city_id,p_slug,p_name,p_blurb,
      extensions.st_setsrid(extensions.st_makepoint(p_lon,p_lat),4326)::extensions.geography,
      p_sort_order,p_is_active) returning id into v_id;
  else
    select a.city_id,to_jsonb(a) into v_old_city,v_before from public.areas a where a.id=p_id for update;
    if v_before is null then raise exception 'area not found' using errcode = 'P0002'; end if;
    if v_old_city <> p_city_id and not (app_private.has_staff_role('admin') or
      app_private.has_staff_role('super_admin')) then
      raise exception 'city move denied' using errcode = '42501'; end if;
    if not app_private.staff_city_scope(v_old_city) then raise exception 'city scope denied' using errcode = '42501'; end if;
    update public.areas set city_id=p_city_id,slug=p_slug,name=p_name,blurb=p_blurb,
      centroid=extensions.st_setsrid(extensions.st_makepoint(p_lon,p_lat),4326)::extensions.geography,
      sort_order=p_sort_order,is_active=p_is_active where id=p_id returning id into v_id;
  end if;
  select to_jsonb(a) into v_after from public.areas a where a.id=v_id;
  perform public.log_audit('area.save','areas',v_id,v_before,v_after,p_reason);
  return v_id;
end;
$$;
revoke all on function public.save_area(uuid,uuid,text,text,text,double precision,double precision,integer,boolean,text) from public,anon;
grant execute on function public.save_area(uuid,uuid,text,text,text,double precision,double precision,integer,boolean,text) to authenticated;

create function public.save_feature_flag(p_key text, p_city_id uuid, p_enabled boolean,
  p_description text, p_is_public boolean, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_before jsonb; v_after jsonb; v_id uuid;
begin
  if auth.uid() is null or not (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')) then
    raise exception 'admin required' using errcode = '42501'; end if;
  if length(trim(coalesce(p_reason,''))) < 10 then raise exception 'reason required' using errcode = '22023'; end if;
  select to_jsonb(f), f.id into v_before,v_id from public.feature_flags f
  where f.key=p_key and f.city_id is not distinct from p_city_id for update;
  if v_id is null then
    insert into public.feature_flags(key,city_id,enabled,description,is_public,updated_by)
    values (p_key,p_city_id,p_enabled,p_description,p_is_public,auth.uid()) returning id into v_id;
  else
    update public.feature_flags set enabled=p_enabled,description=p_description,
      is_public=p_is_public,updated_by=auth.uid() where id=v_id;
  end if;
  select to_jsonb(f) into v_after from public.feature_flags f where f.id=v_id;
  perform public.log_audit('feature_flag.save','feature_flags',v_id,v_before,v_after,p_reason);
  return v_id;
end;
$$;
revoke all on function public.save_feature_flag(text,uuid,boolean,text,boolean,text) from public,anon;
grant execute on function public.save_feature_flag(text,uuid,boolean,text,boolean,text) to authenticated;

create function public.save_app_config(p_key text,p_value jsonb,p_is_public boolean,p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_before jsonb; v_after jsonb; v_id uuid;
begin
  if auth.uid() is null or not (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')) then
    raise exception 'admin required' using errcode = '42501'; end if;
  if length(trim(coalesce(p_reason,''))) < 10 then raise exception 'reason required' using errcode = '22023'; end if;
  select to_jsonb(c),c.id into v_before,v_id from public.app_config c where c.key=p_key for update;
  if v_id is null then
    insert into public.app_config(key,value,is_public,updated_by)
    values (p_key,p_value,p_is_public,auth.uid()) returning id into v_id;
  else
    update public.app_config set value=p_value,is_public=p_is_public,
      version=version+1,updated_by=auth.uid() where id=v_id;
  end if;
  select to_jsonb(c) into v_after from public.app_config c where c.id=v_id;
  perform public.log_audit('app_config.save','app_config',v_id,v_before,v_after,p_reason);
  return v_id;
end;
$$;
revoke all on function public.save_app_config(text,jsonb,boolean,text) from public,anon;
grant execute on function public.save_app_config(text,jsonb,boolean,text) to authenticated;

insert into public.cities(slug,name,state,state_code,centroid,sort_order) values
  ('calabar','Calabar','Cross River','CR',extensions.st_setsrid(extensions.st_makepoint(8.3417,4.9589),4326)::extensions.geography,1),
  ('uyo','Uyo','Akwa Ibom','AK',extensions.st_setsrid(extensions.st_makepoint(7.9333,5.0333),4326)::extensions.geography,2)
on conflict (slug) do nothing;
insert into public.areas(city_id,slug,name,centroid,sort_order)
select c.id,v.slug,v.name,extensions.st_setsrid(extensions.st_makepoint(v.lon,v.lat),4326)::extensions.geography,v.ord
from (values
  ('calabar','marian','Marian',8.3410,4.9680,1),
  ('calabar','state-housing','State Housing',8.3260,4.9740,2),
  ('calabar','etta-agbor','Etta Agbor',8.3450,4.9800,3),
  ('calabar','calabar-south','Calabar South',8.3290,4.9410,4),
  ('calabar','8-miles','8 Miles',8.3600,5.0250,5),
  ('calabar','satellite-town','Satellite Town',8.3650,4.9900,6),
  ('calabar','ikot-ansa','Ikot Ansa',8.3500,4.9910,7),
  ('calabar','atimbo','Atimbo',8.3850,4.9490,8),
  ('calabar','big-qua','Big Qua',8.3560,4.9560,9),
  ('calabar','unical-area','UNICAL area',8.3420,4.9540,10),
  ('uyo','shelter-afrique','Shelter Afrique',7.9180,5.0450,1),
  ('uyo','ewet-housing','Ewet Housing',7.9300,5.0390,2),
  ('uyo','oron-road','Oron Road',7.9430,5.0270,3),
  ('uyo','aka-road','Aka Road',7.9230,5.0210,4),
  ('uyo','nwaniba-road','Nwaniba Road',7.9570,5.0280,5),
  ('uyo','ikot-ekpene-road','Ikot Ekpene Road',7.9160,5.0570,6),
  ('uyo','itam','Itam',7.9510,5.0570,7),
  ('uyo','abak-road','Abak Road',7.9010,5.0280,8),
  ('uyo','use-offot','Use Offot',7.9440,5.0450,9),
  ('uyo','uniuyo-area','UNIUYO area',7.9230,5.0430,10)
) as v(city_slug,slug,name,lon,lat,ord)
join public.cities c on c.slug=v.city_slug
on conflict (city_id,slug) do nothing;

insert into public.feature_flags(key,enabled,description) values
  ('rentals',false,'Rental transactions: release 2'),
  ('spaces',false,'Space bookings: release 2'),
  ('live_calling',false,'LiveKit calling: release 2'),
  ('ai_assistant',false,'AI budget and tool gateway required'),
  ('business_claims',false,'Claim verification workflow required'),
  ('advanced_verification',false,'Licensed identity provider required'),
  ('promotions',false,'Paid placements: release 2');
