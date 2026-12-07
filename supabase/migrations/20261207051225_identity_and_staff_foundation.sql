-- Identity and staff foundation. Application writes are deliberately withheld until
-- narrow domain RPCs can enforce their own invariants.
create type public.staff_role as enum
  ('support', 'verification', 'moderator', 'finance', 'resolution',
   'city_manager', 'admin', 'super_admin');
create type public.profile_state as enum ('pending', 'active', 'suspended', 'deleted');

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.set_updated_at() from public, anon, authenticated;

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete restrict,
  display_name text not null check (length(trim(display_name)) between 2 and 80),
  avatar_path text,
  state public.profile_state not null default 'pending',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint accounts_deleted_state check (deleted_at is null or state = 'deleted')
);
create index accounts_active_idx on public.accounts (created_at desc, id) where state = 'active';
create trigger accounts_updated_at before update on public.accounts
for each row execute function public.set_updated_at();
alter table public.accounts enable row level security;
create policy accounts_public_active on public.accounts for select to anon
using (state = 'active' and deleted_at is null);
create policy accounts_authenticated_active on public.accounts for select to authenticated
using ((state = 'active' and deleted_at is null) or auth_user_id = (select auth.uid()));

-- Phone, email, address, exact location and identity evidence never sit on accounts.
create table public.account_private (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null unique references public.accounts(id) on delete restrict,
  phone_e164 text check (phone_e164 is null or phone_e164 ~ '^\+234[789][01][0-9]{8}$'),
  contact_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger account_private_updated_at before update on public.account_private
for each row execute function public.set_updated_at();
alter table public.account_private enable row level security;
create policy account_private_owner_read on public.account_private for select to authenticated
using (exists (select 1 from public.accounts a where a.id = account_id and a.auth_user_id = (select auth.uid())));

-- Assignment is service-only. A JWT role claim cannot grant staff access.
create table public.staff_memberships (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete restrict,
  role public.staff_role not null,
  city text check (city in ('calabar', 'uyo')),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint city_manager_scope check ((role = 'city_manager') = (city is not null))
);
create unique index staff_memberships_active_role on public.staff_memberships(account_id, role)
where revoked_at is null;
create trigger staff_memberships_updated_at before update on public.staff_memberships
for each row execute function public.set_updated_at();
alter table public.staff_memberships enable row level security;

create function public.has_role(requested_role public.staff_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff_memberships m
    join public.accounts a on a.id = m.account_id
    where a.auth_user_id = (select auth.uid()) and a.state = 'active'
      and a.deleted_at is null and m.role = requested_role and m.revoked_at is null
  );
$$;
create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff_memberships m
    join public.accounts a on a.id = m.account_id
    where a.auth_user_id = (select auth.uid()) and a.state = 'active'
      and a.deleted_at is null and m.revoked_at is null
  );
$$;
revoke all on function public.has_role(public.staff_role) from public, anon;
revoke all on function public.is_staff() from public, anon;
grant execute on function public.has_role(public.staff_role), public.is_staff() to authenticated;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.accounts(id) on delete restrict,
  actor_role public.staff_role,
  action text not null check (length(action) between 3 and 120),
  table_name text not null,
  record_id uuid not null,
  before_row jsonb,
  after_row jsonb,
  reason text not null check (length(trim(reason)) >= 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index audit_logs_record_idx on public.audit_logs(table_name, record_id, created_at desc);
create function public.reject_audit_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'audit logs are append-only' using errcode = '55000';
end;
$$;
create trigger audit_logs_immutable before update or delete on public.audit_logs
for each row execute function public.reject_audit_change();
alter table public.audit_logs enable row level security;
revoke all on function public.reject_audit_change() from public, anon, authenticated;

-- Internal only: staff RPCs call this after authorisation and in the same transaction.
create function public.log_audit(
  p_action text, p_table text, p_record_id uuid, p_before jsonb,
  p_after jsonb, p_reason text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid;
  v_role public.staff_role;
  v_id uuid;
begin
  if length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'audit reason must have at least 10 characters' using errcode = '22023';
  end if;
  select a.id, m.role into v_actor, v_role
    from public.accounts a join public.staff_memberships m on m.account_id = a.id
    where a.auth_user_id = (select auth.uid()) and a.state = 'active'
      and m.revoked_at is null
    order by case m.role when 'super_admin' then 0 when 'admin' then 1 else 2 end
    limit 1;
  if v_actor is null and (select auth.role()) <> 'service_role' then
    raise exception 'staff access required' using errcode = '42501';
  end if;
  insert into public.audit_logs(actor_id, actor_role, action, table_name,
    record_id, before_row, after_row, reason)
  values (v_actor, v_role, p_action, p_table, p_record_id, p_before, p_after, p_reason)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.log_audit(text,text,uuid,jsonb,jsonb,text)
from public, anon, authenticated;
grant execute on function public.log_audit(text,text,uuid,jsonb,jsonb,text) to service_role;

-- Supabase service_role bypasses RLS. Explicit grants are kept narrow for clients.
revoke all on public.accounts, public.account_private,
  public.staff_memberships, public.audit_logs from anon, authenticated;
grant select on public.accounts to anon, authenticated;
grant select on public.account_private to authenticated;
