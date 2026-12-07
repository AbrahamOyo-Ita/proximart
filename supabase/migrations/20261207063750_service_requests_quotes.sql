create type public.request_status as enum
  ('draft','open','quoted','selected','booked','in_progress','completed','cancelled','expired','disputed','resolved');
create type public.request_flexibility as enum ('asap','fixed','flexible');
create type public.invitation_status as enum ('new','quoted','declined','expired');
create type public.quotation_status as enum ('sent','accepted','declined','expired');
create type public.service_actor as enum ('customer','professional','system','resolution');
create type public.booking_payment_mode as enum ('pay_full','pay_deposit','pay_on_completion');

create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  category_id uuid not null references public.service_categories(id) on delete restrict,
  description text not null check(length(trim(description)) between 20 and 1000),
  area_id uuid not null references public.areas(id) on delete restrict,
  time_window tstzrange check(time_window is null or not isempty(time_window)),
  flexibility public.request_flexibility not null default 'flexible',
  budget_min_kobo bigint not null default 0 check(budget_min_kobo>=0),
  budget_max_kobo bigint not null default 0 check(budget_max_kobo>=0),
  status public.request_status not null default 'open',
  expires_at timestamptz not null default (now()+interval '7 days'),
  idempotency_key text not null check(length(idempotency_key) between 8 and 120),
  input_hash text not null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(customer_id,idempotency_key),
  check(budget_max_kobo>=budget_min_kobo),
  check(flexibility<>'fixed' or time_window is not null)
);
create index service_requests_category_area_status on public.service_requests(category_id,area_id,status,created_at desc);
create index service_requests_area on public.service_requests(area_id);
create index service_requests_customer_status on public.service_requests(customer_id,status,created_at desc);
create index service_requests_expire on public.service_requests(expires_at) where status in ('open','quoted');
create trigger service_requests_updated_at before update on public.service_requests
for each row execute function public.set_updated_at();
alter table public.service_requests enable row level security;

create table public.request_private (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.service_requests(id) on delete restrict,
  address_id uuid not null references public.addresses(id) on delete restrict,
  point extensions.geography(Point,4326) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index request_private_address on public.request_private(address_id);
create index request_private_point_gist on public.request_private using gist(point);
create trigger request_private_updated_at before update on public.request_private
for each row execute function public.set_updated_at();
alter table public.request_private enable row level security;
create policy request_private_customer_read on public.request_private for select to authenticated
using (exists(select 1 from public.service_requests r where r.id=request_id and r.customer_id=(select auth.uid())));
revoke all on public.request_private from anon,authenticated;
grant select on public.request_private to authenticated;

create table public.request_images (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete restrict,
  storage_path text not null unique,
  sort_order smallint not null check(sort_order between 0 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(request_id,sort_order)
);
create index request_images_request on public.request_images(request_id);
create trigger request_images_updated_at before update on public.request_images
for each row execute function public.set_updated_at();
alter table public.request_images enable row level security;

create table public.request_invitations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete restrict,
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  status public.invitation_status not null default 'new',
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(request_id,professional_id)
);
create index request_invitations_professional_status on public.request_invitations(professional_id,status,created_at desc);
create trigger request_invitations_updated_at before update on public.request_invitations
for each row execute function public.set_updated_at();
alter table public.request_invitations enable row level security;

create function app_private.can_read_request(p_request_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.service_requests r where r.id=p_request_id and r.customer_id=auth.uid())
    or exists(select 1 from public.request_invitations i join public.professional_profiles p
      on p.id=i.professional_id where i.request_id=p_request_id and p.owner_id=auth.uid());
$$;
revoke all on function app_private.can_read_request(uuid) from public,anon;
grant execute on function app_private.can_read_request(uuid) to authenticated;
create policy service_requests_party_read on public.service_requests for select to authenticated
using (app_private.can_read_request(id) and deleted_at is null);
create policy request_images_party_read on public.request_images for select to authenticated
using (app_private.can_read_request(request_id));
create policy request_invitations_customer_read on public.request_invitations for select to authenticated
using (exists(select 1 from public.service_requests r where r.id=request_id and r.customer_id=(select auth.uid())));
create policy request_invitations_professional_read on public.request_invitations for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.service_requests,public.request_images,public.request_invitations from anon,authenticated;
grant select on public.service_requests,public.request_images,public.request_invitations to authenticated;

create table public.request_transitions (
  id uuid primary key default gen_random_uuid(),
  from_status public.request_status not null,
  to_status public.request_status not null,
  actor public.service_actor not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(from_status,to_status,actor)
);
create trigger request_transitions_updated_at before update on public.request_transitions
for each row execute function public.set_updated_at();
alter table public.request_transitions enable row level security;
revoke all on public.request_transitions from anon,authenticated;

create table public.request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete restrict,
  from_status public.request_status,
  to_status public.request_status not null,
  actor_id uuid references public.profiles(id) on delete restrict,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index request_events_request_time on public.request_events(request_id,created_at,id);
create index request_events_actor on public.request_events(actor_id);
create trigger request_events_updated_at before update on public.request_events
for each row execute function public.set_updated_at();
create trigger request_events_immutable before update or delete on public.request_events
for each row execute function public.reject_audit_change();
alter table public.request_events enable row level security;
create policy request_events_party_read on public.request_events for select to authenticated
using (app_private.can_read_request(request_id));
revoke all on public.request_events from anon,authenticated;
grant select on public.request_events to authenticated;

select pgmq.create('notifications');
create function app_private.enqueue_service_notice(p_user_id uuid,p_kind text,p_entity_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform pgmq.send('notifications',jsonb_build_object('user_id',p_user_id,
    'kind',p_kind,'entity_id',p_entity_id));
end;
$$;
revoke all on function app_private.enqueue_service_notice(uuid,text,uuid) from public,anon,authenticated;

create function app_private.set_request_status(p_request_id uuid,p_to public.request_status,
  p_actor public.service_actor,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare v_row public.service_requests%rowtype;
begin
  select * into v_row from public.service_requests where id=p_request_id for update;
  if not found then raise exception 'request not found' using errcode='P0002'; end if;
  if p_actor='customer' and (auth.uid() is null or auth.uid()<>v_row.customer_id) then
    raise exception 'customer required' using errcode='42501'; end if;
  if p_actor in ('system','resolution') and auth.role()<>'service_role' and session_user<>'postgres' then
    raise exception 'service role required' using errcode='42501'; end if;
  if p_actor='professional' and not exists(select 1 from public.request_invitations i
    join public.professional_profiles p on p.id=i.professional_id
    where i.request_id=p_request_id and p.owner_id=auth.uid()) then
    raise exception 'invited professional required' using errcode='42501'; end if;
  if not exists(select 1 from public.request_transitions t where t.from_status=v_row.status
    and t.to_status=p_to and t.actor=p_actor) then
    raise exception 'invalid request transition' using errcode='22023'; end if;
  update public.service_requests set status=p_to where id=p_request_id;
  insert into public.request_events(request_id,from_status,to_status,actor_id,reason)
  values(p_request_id,v_row.status,p_to,auth.uid(),p_reason);
  perform app_private.enqueue_service_notice(v_row.customer_id,'request.'||p_to::text,p_request_id);
end;
$$;
revoke all on function app_private.set_request_status(uuid,public.request_status,public.service_actor,text)
from public,anon,authenticated;

create table public.subscription_entitlements (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  key text not null check(key='monthly_quote_limit'),
  limit_count integer not null check(limit_count between 0 and 1000),
  period_start timestamptz not null,
  period_end timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check(period_end>period_start),
  unique(professional_id,key,period_start)
);
create index subscription_entitlements_active on public.subscription_entitlements(professional_id,key,period_end desc);
create trigger subscription_entitlements_updated_at before update on public.subscription_entitlements
for each row execute function public.set_updated_at();
alter table public.subscription_entitlements enable row level security;
create policy subscription_entitlements_owner_read on public.subscription_entitlements for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.subscription_entitlements from anon,authenticated;
grant select on public.subscription_entitlements to authenticated;

create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete restrict,
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  message text not null default '' check(length(message)<=2000),
  materials_included text not null default '',
  materials_excluded text not null default '',
  visit_fee_kobo bigint not null default 0 check(visit_fee_kobo>=0),
  transport_fee_kobo bigint not null default 0 check(transport_fee_kobo>=0),
  total_kobo bigint not null default 0 check(total_kobo>=0),
  deposit_percent smallint not null default 0 check(deposit_percent between 0 and 50),
  deposit_kobo bigint not null default 0 check(deposit_kobo>=0),
  payment_mode public.booking_payment_mode not null default 'pay_on_completion',
  proposed_window tstzrange not null check(not isempty(proposed_window)),
  correction_days smallint not null default 0 check(correction_days between 0 and 90),
  status public.quotation_status not null default 'sent',
  expires_at timestamptz not null default (now()+interval '72 hours'),
  idempotency_key text not null check(length(idempotency_key) between 8 and 120),
  input_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(professional_id,idempotency_key),
  unique(request_id,professional_id)
);
create index quotations_request_status on public.quotations(request_id,status,created_at desc);
create index quotations_professional_status on public.quotations(professional_id,status,created_at desc);
create index quotations_expire on public.quotations(expires_at) where status='sent';
create trigger quotations_updated_at before update on public.quotations
for each row execute function public.set_updated_at();
alter table public.quotations enable row level security;
create policy quotations_customer_read on public.quotations for select to authenticated
using (exists(select 1 from public.service_requests r where r.id=request_id and r.customer_id=(select auth.uid())));
create policy quotations_professional_read on public.quotations for select to authenticated
using (exists(select 1 from public.professional_profiles p where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.quotations from anon,authenticated;
grant select on public.quotations to authenticated;

create table public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete restrict,
  kind text not null check(kind in ('labour','material')),
  label text not null check(length(trim(label)) between 2 and 160),
  quantity integer not null check(quantity between 1 and 10000),
  unit_price_kobo bigint not null check(unit_price_kobo>=0),
  line_total_kobo bigint generated always as (quantity::bigint*unit_price_kobo) stored,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(quotation_id,sort_order)
);
create index quotation_items_quote on public.quotation_items(quotation_id);
create trigger quotation_items_updated_at before update on public.quotation_items
for each row execute function public.set_updated_at();
alter table public.quotation_items enable row level security;
create policy quotation_items_customer_read on public.quotation_items for select to authenticated
using (exists(select 1 from public.quotations q join public.service_requests r on r.id=q.request_id
  where q.id=quotation_id and r.customer_id=(select auth.uid())));
create policy quotation_items_professional_read on public.quotation_items for select to authenticated
using (exists(select 1 from public.quotations q join public.professional_profiles p on p.id=q.professional_id
  where q.id=quotation_id and p.owner_id=(select auth.uid())));
revoke all on public.quotation_items from anon,authenticated;
grant select on public.quotation_items to authenticated;

create function app_private.recompute_quote_total() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_quote_id uuid; v_total bigint;
begin
  v_quote_id:=case when tg_op='DELETE' then old.quotation_id else new.quotation_id end;
  select q.visit_fee_kobo+q.transport_fee_kobo+
    coalesce((select sum(i.line_total_kobo)::bigint from public.quotation_items i where i.quotation_id=q.id),0)
  into v_total from public.quotations q where q.id=v_quote_id for update;
  update public.quotations set total_kobo=v_total,deposit_kobo=(v_total*deposit_percent/100)
  where id=v_quote_id;
  return null;
end;
$$;
revoke all on function app_private.recompute_quote_total() from public,anon,authenticated;
create trigger quotation_items_recompute after insert or update or delete on public.quotation_items
for each row execute function app_private.recompute_quote_total();

create table public.quotation_transitions (
  id uuid primary key default gen_random_uuid(),
  from_status public.quotation_status not null,
  to_status public.quotation_status not null,
  actor public.service_actor not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(from_status,to_status,actor)
);
create trigger quotation_transitions_updated_at before update on public.quotation_transitions
for each row execute function public.set_updated_at();
alter table public.quotation_transitions enable row level security;
revoke all on public.quotation_transitions from anon,authenticated;
create table public.quotation_events (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete restrict,
  from_status public.quotation_status,
  to_status public.quotation_status not null,
  actor_id uuid references public.profiles(id) on delete restrict,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index quotation_events_quote_time on public.quotation_events(quotation_id,created_at,id);
create index quotation_events_actor on public.quotation_events(actor_id);
create trigger quotation_events_updated_at before update on public.quotation_events
for each row execute function public.set_updated_at();
create trigger quotation_events_immutable before update or delete on public.quotation_events
for each row execute function public.reject_audit_change();
alter table public.quotation_events enable row level security;
create policy quotation_events_customer_read on public.quotation_events for select to authenticated
using (exists(select 1 from public.quotations q join public.service_requests r on r.id=q.request_id
  where q.id=quotation_id and r.customer_id=(select auth.uid())));
create policy quotation_events_professional_read on public.quotation_events for select to authenticated
using (exists(select 1 from public.quotations q join public.professional_profiles p on p.id=q.professional_id
  where q.id=quotation_id and p.owner_id=(select auth.uid())));
revoke all on public.quotation_events from anon,authenticated;
grant select on public.quotation_events to authenticated;

create function app_private.set_quote_status(p_quote_id uuid,p_to public.quotation_status,
  p_actor public.service_actor,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare v_row public.quotations%rowtype; v_customer uuid; v_owner uuid;
begin
  select * into v_row from public.quotations where id=p_quote_id for update;
  if not found then raise exception 'quote not found' using errcode='P0002'; end if;
  select r.customer_id,p.owner_id into v_customer,v_owner from public.service_requests r
    join public.professional_profiles p on p.id=v_row.professional_id where r.id=v_row.request_id;
  if p_actor='customer' and (auth.uid() is null or auth.uid()<>v_customer) then
    raise exception 'customer required' using errcode='42501'; end if;
  if p_actor='professional' and (auth.uid() is null or auth.uid()<>v_owner) then
    raise exception 'professional required' using errcode='42501'; end if;
  if p_actor in ('system','resolution') and auth.role()<>'service_role' and session_user<>'postgres' then
    raise exception 'service role required' using errcode='42501'; end if;
  if not exists(select 1 from public.quotation_transitions t where t.from_status=v_row.status
    and t.to_status=p_to and t.actor=p_actor) then
    raise exception 'invalid quote transition' using errcode='22023'; end if;
  update public.quotations set status=p_to where id=p_quote_id;
  insert into public.quotation_events(quotation_id,from_status,to_status,actor_id,reason)
  values(p_quote_id,v_row.status,p_to,auth.uid(),p_reason);
  perform app_private.enqueue_service_notice(v_customer,'quote.'||p_to::text,p_quote_id);
  perform app_private.enqueue_service_notice(v_owner,'quote.'||p_to::text,p_quote_id);
end;
$$;
revoke all on function app_private.set_quote_status(uuid,public.quotation_status,public.service_actor,text)
from public,anon,authenticated;

insert into public.request_transitions(from_status,to_status,actor) values
('draft','open','customer'),('open','quoted','system'),('open','selected','customer'),
('quoted','selected','customer'),('selected','booked','system'),
('booked','in_progress','professional'),('in_progress','completed','customer'),
('in_progress','completed','system'),('open','cancelled','customer'),
('quoted','cancelled','customer'),('selected','cancelled','customer'),
('selected','cancelled','professional'),
('booked','cancelled','customer'),('booked','cancelled','professional'),
('open','expired','system'),('quoted','expired','system'),
('booked','disputed','customer'),('booked','disputed','professional'),
('in_progress','disputed','customer'),('in_progress','disputed','professional'),
('completed','disputed','customer'),('completed','disputed','professional'),
('disputed','resolved','resolution');
insert into public.quotation_transitions(from_status,to_status,actor) values
('sent','accepted','customer'),('sent','declined','customer'),
('sent','declined','professional'),('sent','declined','system'),('sent','expired','system');

create function public.create_service_request(p_payload jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_key text; v_hash text; v_existing public.service_requests%rowtype;
  v_category uuid; v_area uuid; v_address uuid; v_start timestamptz; v_end timestamptz;
  v_min bigint; v_max bigint; v_flex public.request_flexibility; v_point extensions.geography(Point,4326);
  v_id uuid; v_image jsonb; v_n integer:=0;
begin
  if v_uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  v_key:=p_payload->>'idempotency_key';
  if length(coalesce(v_key,'')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode='22023'; end if;
  v_hash:=encode(extensions.digest((p_payload-'idempotency_key')::text,'sha256'),'hex');
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text||':'||v_key,0));
  select * into v_existing from public.service_requests where customer_id=v_uid and idempotency_key=v_key;
  if found then
    if v_existing.input_hash<>v_hash then raise exception 'idempotency key reused with different payload' using errcode='23505'; end if;
    return v_existing.id;
  end if;
  v_category:=(p_payload->>'category_id')::uuid;
  v_area:=(p_payload->>'area_id')::uuid;
  v_address:=(p_payload->>'address_id')::uuid;
  v_flex:=coalesce((p_payload->>'flexibility')::public.request_flexibility,'flexible');
  v_start:=(p_payload->>'window_start')::timestamptz;
  v_end:=(p_payload->>'window_end')::timestamptz;
  v_min:=coalesce((p_payload->>'budget_min_kobo')::bigint,0);
  v_max:=coalesce((p_payload->>'budget_max_kobo')::bigint,0);
  if v_min<0 or v_max<v_min or length(trim(coalesce(p_payload->>'description',''))) not between 20 and 1000
    or (v_start is null)<>(v_end is null) or (v_start is not null and (v_end<=v_start or v_end<=now()))
    or (v_flex='fixed' and v_start is null) then
    raise exception 'invalid service request' using errcode='22023'; end if;
  if not exists(select 1 from public.service_categories where id=v_category and is_active) then
    raise exception 'inactive service category' using errcode='22023'; end if;
  select coalesce(a.point,ar.centroid) into v_point from public.addresses a
    join public.areas ar on ar.id=a.area_id where a.id=v_address and a.owner_id=v_uid
    and a.deleted_at is null and a.area_id=v_area;
  if v_point is null then raise exception 'owned address in request area required' using errcode='42501'; end if;
  insert into public.service_requests(customer_id,category_id,description,area_id,time_window,
    flexibility,budget_min_kobo,budget_max_kobo,idempotency_key,input_hash)
  values(v_uid,v_category,p_payload->>'description',v_area,
    case when v_start is null then null else tstzrange(v_start,v_end,'[)') end,
    v_flex,v_min,v_max,v_key,v_hash) returning id into v_id;
  insert into public.request_private(request_id,address_id,point) values(v_id,v_address,v_point);
  for v_image in select value from jsonb_array_elements(coalesce(p_payload->'image_paths','[]'::jsonb)) loop
    if v_n>=6 or jsonb_typeof(v_image)<>'string' or
      left(v_image #>> '{}',length('requests/'||v_uid::text||'/'))<>'requests/'||v_uid::text||'/' then
      raise exception 'invalid request image path' using errcode='22023'; end if;
    insert into public.request_images(request_id,storage_path,sort_order)
    values(v_id,v_image #>> '{}',v_n);
    v_n:=v_n+1;
  end loop;
  insert into public.request_events(request_id,to_status,actor_id,reason)
  values(v_id,'open',v_uid,'Customer submitted request');
  perform app_private.enqueue_service_notice(v_uid,'request.open',v_id);
  return v_id;
end;
$$;
revoke all on function public.create_service_request(jsonb) from public,anon;
grant execute on function public.create_service_request(jsonb) to authenticated;

create function public.send_quote(p_request_id uuid,p_payload jsonb,p_idempotency_key text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_prof public.professional_profiles%rowtype;
  v_request public.service_requests%rowtype; v_existing public.quotations%rowtype;
  v_hash text; v_limit integer; v_used integer; v_recent integer; v_id uuid;
  v_item jsonb; v_n integer:=0; v_start timestamptz; v_end timestamptz;
  v_visit bigint; v_transport bigint; v_deposit smallint;
begin
  if v_uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if length(coalesce(p_idempotency_key,'')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode='22023'; end if;
  select * into v_prof from public.professional_profiles where owner_id=v_uid and status='active' and deleted_at is null;
  if not found then raise exception 'active professional required' using errcode='42501'; end if;
  v_hash:=encode(extensions.digest((jsonb_build_object('request_id',p_request_id,'payload',p_payload))::text,'sha256'),'hex');
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('quote:'||v_prof.id::text,0));
  select * into v_existing from public.quotations where professional_id=v_prof.id and idempotency_key=p_idempotency_key;
  if found then
    if v_existing.input_hash<>v_hash then raise exception 'idempotency key reused with different payload' using errcode='23505'; end if;
    return v_existing.id;
  end if;
  select * into v_request from public.service_requests where id=p_request_id for update;
  if not found or v_request.status not in ('open','quoted') or v_request.expires_at<=now() then
    raise exception 'request not open' using errcode='22023'; end if;
  if not exists(select 1 from public.request_invitations i where i.request_id=p_request_id
      and i.professional_id=v_prof.id and i.status='new') then
    raise exception 'invitation required' using errcode='42501'; end if;
  select coalesce((select e.limit_count from public.subscription_entitlements e
    where e.professional_id=v_prof.id and e.key='monthly_quote_limit'
      and e.period_start<=now() and e.period_end>now()
    order by e.period_start desc limit 1),5) into v_limit;
  select count(*) into v_used from public.quotations q where q.professional_id=v_prof.id
    and q.created_at>=date_trunc('month',now()) and q.created_at<date_trunc('month',now())+interval '1 month';
  if v_used>=v_limit then raise exception 'monthly quote limit reached' using errcode='23514'; end if;
  select count(*) into v_recent from public.quotations q where q.professional_id=v_prof.id and q.created_at>now()-interval '1 hour';
  if v_recent>=5 then raise exception 'quote rate limit reached' using errcode='42900'; end if;
  v_start:=(p_payload->>'scheduled_start')::timestamptz;
  v_end:=(p_payload->>'scheduled_end')::timestamptz;
  v_visit:=coalesce((p_payload->>'visit_fee_kobo')::bigint,0);
  v_transport:=coalesce((p_payload->>'transport_fee_kobo')::bigint,0);
  v_deposit:=coalesce((p_payload->>'deposit_percent')::smallint,0);
  if v_start is null or v_end is null or v_end<=v_start or v_start<=now()
    or v_visit<0 or v_transport<0 or v_deposit not between 0 and 50
    or jsonb_typeof(p_payload->'items')<>'array'
    or jsonb_array_length(p_payload->'items') not between 1 and 20 then
    raise exception 'invalid quotation' using errcode='22023'; end if;
  insert into public.quotations(request_id,professional_id,message,materials_included,
    materials_excluded,visit_fee_kobo,transport_fee_kobo,proposed_window,
    correction_days,deposit_percent,payment_mode,idempotency_key,input_hash)
  values(p_request_id,v_prof.id,coalesce(p_payload->>'message',''),
    coalesce(p_payload->>'materials_included',''),coalesce(p_payload->>'materials_excluded',''),
    v_visit,v_transport,tstzrange(v_start,v_end,'[)'),
    coalesce((p_payload->>'correction_days')::smallint,0),v_deposit,
    coalesce((p_payload->>'payment_mode')::public.booking_payment_mode,'pay_on_completion'),
    p_idempotency_key,v_hash)
  returning id into v_id;
  for v_item in select value from jsonb_array_elements(p_payload->'items') loop
    insert into public.quotation_items(quotation_id,kind,label,quantity,unit_price_kobo,sort_order)
    values(v_id,v_item->>'kind',v_item->>'label',(v_item->>'quantity')::integer,
      (v_item->>'unit_price_kobo')::bigint,v_n);
    v_n:=v_n+1;
  end loop;
  if (select total_kobo from public.quotations where id=v_id)<=0 then
    raise exception 'quote total must be positive' using errcode='22023'; end if;
  update public.request_invitations set status='quoted' where request_id=p_request_id and professional_id=v_prof.id;
  insert into public.quotation_events(quotation_id,to_status,actor_id,reason)
  values(v_id,'sent',v_uid,'Professional sent quote');
  if v_request.status='open' then
    if not exists(select 1 from public.request_transitions where from_status='open'
      and to_status='quoted' and actor='system') then
      raise exception 'invalid request transition' using errcode='22023'; end if;
    update public.service_requests set status='quoted' where id=p_request_id;
    insert into public.request_events(request_id,from_status,to_status,actor_id,reason)
    values(p_request_id,'open','quoted',null,'First valid quote');
    perform app_private.enqueue_service_notice(v_request.customer_id,'request.quoted',p_request_id);
  end if;
  perform app_private.enqueue_service_notice(v_request.customer_id,'quote.sent',v_id);
  return v_id;
end;
$$;
revoke all on function public.send_quote(uuid,jsonb,text) from public,anon;
grant execute on function public.send_quote(uuid,jsonb,text) to authenticated;
