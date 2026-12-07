create type public.marketplace_role as enum
  ('customer','professional','vendor','seller','rental_owner','space_owner','business_owner','agent');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  first_name text not null check (length(trim(first_name)) between 1 and 80),
  last_name text not null default '' check (length(last_name) <= 80),
  avatar_path text,
  city_id uuid references public.cities(id) on delete restrict,
  area_id uuid,
  phone_verified_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_area_city check (area_id is null or city_id is not null),
  constraint profiles_area_city_fk foreign key (area_id, city_id)
    references public.areas(id, city_id) on delete restrict
);
create index profiles_city_area on public.profiles(city_id, area_id) where deleted_at is null;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
alter table public.profiles enable row level security;
create policy profiles_owner_read on public.profiles for select to authenticated
using (id = (select auth.uid()) and deleted_at is null);
create policy profiles_owner_update on public.profiles for update to authenticated
using (id = (select auth.uid()) and deleted_at is null)
with check (id = (select auth.uid()) and deleted_at is null);
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, last_name, avatar_path, city_id, area_id)
  on public.profiles to authenticated;

-- Deliberately fixed-column definer view. The underlying table remains owner-only.
create view public.public_profiles with (security_barrier = true) as
select p.id, p.first_name,
  case when p.last_name = '' then '' else left(p.last_name, 1) || '.' end as last_initial,
  p.avatar_path, p.city_id, p.area_id
from public.profiles p where p.deleted_at is null;
revoke all on public.public_profiles from public;
grant select on public.public_profiles to anon, authenticated;

create table public.profile_private (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete restrict,
  phone text check (phone is null or phone ~ '^\+234[789][01][0-9]{8}$'),
  email text,
  date_of_birth date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profile_private_updated_at before update on public.profile_private
for each row execute function public.set_updated_at();
alter table public.profile_private enable row level security;
create policy profile_private_owner_read on public.profile_private for select to authenticated
using (user_id = (select auth.uid()));
revoke all on public.profile_private from anon, authenticated;
grant select on public.profile_private to authenticated;

create function app_private.create_auth_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_first text := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''), 'Member'), 80);
  v_last text := left(coalesce(trim(new.raw_user_meta_data ->> 'last_name'), ''), 80);
begin
  insert into public.profiles(id, first_name, last_name, phone_verified_at)
  values (new.id, v_first, v_last, new.phone_confirmed_at)
  on conflict (id) do nothing;
  insert into public.profile_private(user_id, phone, email)
  values (new.id, nullif(new.phone, ''), new.email)
  on conflict (user_id) do nothing;
  -- Keep the deployed B0 audit FK viable until accounts is retired in a later stage.
  insert into public.accounts(auth_user_id, display_name, state)
  values (new.id, left(trim(v_first || ' ' || v_last), 80), 'active')
  on conflict (auth_user_id) do nothing;
  return new;
end;
$$;
revoke all on function app_private.create_auth_profile() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
for each row execute function app_private.create_auth_profile();
insert into public.profiles(id, first_name, last_name, phone_verified_at)
select u.id, left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'first_name'), ''), 'Member'), 80),
  left(coalesce(trim(u.raw_user_meta_data ->> 'last_name'), ''), 80), u.phone_confirmed_at
from auth.users u on conflict (id) do nothing;
insert into public.profile_private(user_id, phone, email)
select u.id, nullif(u.phone, ''), u.email from auth.users u
on conflict (user_id) do nothing;
insert into public.accounts(auth_user_id, display_name, state)
select u.id, left(trim(coalesce(nullif(u.raw_user_meta_data ->> 'first_name', ''), 'Member') ||
  ' ' || coalesce(u.raw_user_meta_data ->> 'last_name', '')), 80), 'active'::public.profile_state
from auth.users u on conflict (auth_user_id) do nothing;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  role public.marketplace_role not null,
  paused_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, role)
);
create trigger user_roles_updated_at before update on public.user_roles
for each row execute function public.set_updated_at();
alter table public.user_roles enable row level security;
create policy user_roles_owner_read on public.user_roles for select to authenticated
using (user_id = (select auth.uid()));
revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;

create function app_private.has_role(p_role public.marketplace_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles r join public.profiles p on p.id = r.user_id
    where r.user_id = (select auth.uid()) and r.role = p_role
      and r.paused_at is null and p.deleted_at is null);
$$;
revoke all on function app_private.has_role(public.marketplace_role) from public, anon;
grant execute on function app_private.has_role(public.marketplace_role) to authenticated;

create function public.add_marketplace_role(p_role public.marketplace_role) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not exists
    (select 1 from public.profiles where id = auth.uid() and deleted_at is null) then
    raise exception 'active account required' using errcode = '42501';
  end if;
  if p_role is null or p_role = 'agent' then
    raise exception 'role requires staff approval' using errcode = '42501';
  end if;
  insert into public.user_roles(user_id, role) values (auth.uid(), p_role)
  on conflict (user_id, role) do update set paused_at = null
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.add_marketplace_role(public.marketplace_role) from public, anon;
grant execute on function public.add_marketplace_role(public.marketplace_role) to authenticated;

create function public.pause_role(p_role public.marketplace_role) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  update public.user_roles set paused_at = coalesce(paused_at, now())
  where user_id = auth.uid() and role = p_role returning id into v_id;
  if v_id is null then raise exception 'role not found' using errcode = 'P0002'; end if;
  return v_id;
end;
$$;
revoke all on function public.pause_role(public.marketplace_role) from public, anon;
grant execute on function public.pause_role(public.marketplace_role) to authenticated;

create table public.staff_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  role public.staff_role not null,
  city_id uuid references public.cities(id) on delete restrict,
  granted_by uuid references public.profiles(id) on delete restrict,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_roles_city_scope check ((role = 'city_manager') = (city_id is not null))
);
create unique index staff_roles_active_unique on public.staff_roles(user_id, role)
where revoked_at is null;
create index staff_roles_city_active on public.staff_roles(city_id, role) where revoked_at is null;
create trigger staff_roles_updated_at before update on public.staff_roles
for each row execute function public.set_updated_at();
alter table public.staff_roles enable row level security;
create policy staff_roles_self_read on public.staff_roles for select to authenticated
using (user_id = (select auth.uid()));
revoke all on public.staff_roles from anon, authenticated;
grant select on public.staff_roles to authenticated;

create function app_private.has_staff_role(p_role public.staff_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_roles r join public.profiles p on p.id = r.user_id
    where r.user_id = (select auth.uid()) and r.role = p_role
      and r.revoked_at is null and p.deleted_at is null);
$$;
create or replace function app_private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_roles r join public.profiles p on p.id = r.user_id
    where r.user_id = (select auth.uid()) and r.revoked_at is null and p.deleted_at is null);
$$;
create function app_private.staff_city_scope(p_city_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')
    or exists (select 1 from public.staff_roles r where r.user_id = (select auth.uid())
      and r.role = 'city_manager' and r.city_id = p_city_id and r.revoked_at is null);
$$;
revoke all on function app_private.has_staff_role(public.staff_role),
  app_private.staff_city_scope(uuid) from public, anon;
grant execute on function app_private.has_staff_role(public.staff_role),
  app_private.staff_city_scope(uuid) to authenticated;

-- B0 log_audit keeps its signature and append-only table but now uses B2 staff roles.
create or replace function public.log_audit(
  p_action text, p_table text, p_record_id uuid, p_before jsonb,
  p_after jsonb, p_reason text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_actor uuid; v_role public.staff_role; v_id uuid;
begin
  if length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'audit reason must have at least 10 characters' using errcode = '22023';
  end if;
  select a.id, r.role into v_actor, v_role
  from public.accounts a join public.staff_roles r on r.user_id = a.auth_user_id
  where a.auth_user_id = auth.uid() and r.revoked_at is null
  order by case r.role when 'super_admin' then 0 when 'admin' then 1 else 2 end limit 1;
  if v_actor is null and auth.role() <> 'service_role' then
    raise exception 'staff access required' using errcode = '42501';
  end if;
  insert into public.audit_logs(actor_id, actor_role, action, table_name,
    record_id, before_row, after_row, reason)
  values (v_actor, v_role, p_action, p_table, p_record_id, p_before, p_after, p_reason)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.grant_staff_role(
  p_user_id uuid, p_role public.staff_role, p_city_id uuid, p_reason text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_after jsonb;
begin
  if auth.uid() is null or not app_private.has_staff_role('super_admin') then
    raise exception 'super admin required' using errcode = '42501';
  end if;
  if p_role is null or p_user_id is null or
    ((p_role = 'city_manager') <> (p_city_id is not null)) then
    raise exception 'invalid role or city scope' using errcode = '22023';
  end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'audit reason must have at least 10 characters' using errcode = '22023';
  end if;
  perform 1 from public.profiles where id = p_user_id and deleted_at is null for update;
  if not found then raise exception 'target account not found' using errcode = 'P0002'; end if;
  insert into public.staff_roles(user_id, role, city_id, granted_by)
  values (p_user_id, p_role, p_city_id, auth.uid()) returning id into v_id;
  select to_jsonb(r) into v_after from public.staff_roles r where r.id = v_id;
  perform public.log_audit('staff_role.grant', 'staff_roles', v_id, null, v_after, p_reason);
  return v_id;
end;
$$;
revoke all on function public.grant_staff_role(uuid,public.staff_role,uuid,text) from public, anon;
grant execute on function public.grant_staff_role(uuid,public.staff_role,uuid,text) to authenticated;
