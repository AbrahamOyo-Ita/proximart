create type public.booking_status as enum
  ('awaiting_provider','confirmed','on_the_way','arrived','work_started','work_completed',
   'correction_requested','customer_confirmed','reviewed','cancelled','no_show','disputed','resolved');
create type public.booking_payment_state as enum ('unpaid','paid','refunded');
create type public.service_dispute_status as enum ('open','resolved');

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  professional_id uuid not null references public.professional_profiles(id) on delete restrict,
  request_id uuid not null unique references public.service_requests(id) on delete restrict,
  quotation_id uuid not null unique references public.quotations(id) on delete restrict,
  quote_snapshot jsonb not null,
  scheduled_window tstzrange not null check(not isempty(scheduled_window)),
  address_id uuid not null references public.addresses(id) on delete restrict,
  status public.booking_status not null default 'awaiting_provider',
  payment_mode public.booking_payment_mode not null,
  payment_state public.booking_payment_state not null default 'unpaid',
  amount_kobo bigint not null check(amount_kobo>=0),
  deposit_kobo bigint not null check(deposit_kobo>=0 and deposit_kobo<=amount_kobo),
  accept_idempotency_key text not null check(length(accept_idempotency_key) between 8 and 120),
  work_completed_at timestamptz,
  closed_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(customer_id,accept_idempotency_key)
);
create index bookings_professional_status on public.bookings(professional_id,status,created_at desc);
create index bookings_customer_status on public.bookings(customer_id,status,created_at desc);
create index bookings_address on public.bookings(address_id);
create index bookings_window_gist on public.bookings using gist(scheduled_window);
create trigger bookings_updated_at before update on public.bookings
for each row execute function public.set_updated_at();
alter table public.bookings enable row level security;
create policy bookings_customer_read on public.bookings for select to authenticated
using (customer_id=(select auth.uid()) and deleted_at is null);
create policy bookings_professional_read on public.bookings for select to authenticated
using (deleted_at is null and exists(select 1 from public.professional_profiles p
  where p.id=professional_id and p.owner_id=(select auth.uid())));
revoke all on public.bookings from anon,authenticated;
grant select on public.bookings to authenticated;

create table public.booking_transitions (
  id uuid primary key default gen_random_uuid(),
  from_status public.booking_status not null,
  to_status public.booking_status not null,
  actor public.service_actor not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(from_status,to_status,actor)
);
create trigger booking_transitions_updated_at before update on public.booking_transitions
for each row execute function public.set_updated_at();
alter table public.booking_transitions enable row level security;
revoke all on public.booking_transitions from anon,authenticated;

create table public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  from_status public.booking_status,
  to_status public.booking_status not null,
  actor_id uuid references public.profiles(id) on delete restrict,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index booking_events_booking_time on public.booking_events(booking_id,created_at,id);
create index booking_events_actor on public.booking_events(actor_id);
create trigger booking_events_updated_at before update on public.booking_events
for each row execute function public.set_updated_at();
create trigger booking_events_immutable before update or delete on public.booking_events
for each row execute function public.reject_audit_change();
alter table public.booking_events enable row level security;
create policy booking_events_customer_read on public.booking_events for select to authenticated
using (exists(select 1 from public.bookings b where b.id=booking_id and b.customer_id=(select auth.uid())));
create policy booking_events_professional_read on public.booking_events for select to authenticated
using (exists(select 1 from public.bookings b join public.professional_profiles p on p.id=b.professional_id
  where b.id=booking_id and p.owner_id=(select auth.uid())));
revoke all on public.booking_events from anon,authenticated;
grant select on public.booking_events to authenticated;

create table public.service_disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete restrict,
  opened_by uuid not null references public.profiles(id) on delete restrict,
  reason text not null check(length(trim(reason))>=10),
  status public.service_dispute_status not null default 'open',
  decided_by uuid references public.profiles(id) on delete restrict,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index service_disputes_opened_by on public.service_disputes(opened_by);
create index service_disputes_decided_by on public.service_disputes(decided_by);
create trigger service_disputes_updated_at before update on public.service_disputes
for each row execute function public.set_updated_at();
alter table public.service_disputes enable row level security;
create policy service_disputes_party_read on public.service_disputes for select to authenticated
using (exists(select 1 from public.bookings b join public.professional_profiles p on p.id=b.professional_id
  where b.id=booking_id and (b.customer_id=(select auth.uid()) or p.owner_id=(select auth.uid()))));
revoke all on public.service_disputes from anon,authenticated;
grant select on public.service_disputes to authenticated;

create table public.booking_reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete restrict,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  rating smallint not null check(rating between 1 and 5),
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index booking_reviews_reviewer on public.booking_reviews(reviewer_id);
create trigger booking_reviews_updated_at before update on public.booking_reviews
for each row execute function public.set_updated_at();
alter table public.booking_reviews enable row level security;
create policy booking_reviews_party_read on public.booking_reviews for select to authenticated
using (exists(select 1 from public.bookings b join public.professional_profiles p on p.id=b.professional_id
  where b.id=booking_id and (b.customer_id=(select auth.uid()) or p.owner_id=(select auth.uid()))));
revoke all on public.booking_reviews from anon,authenticated;
grant select on public.booking_reviews to authenticated;

insert into public.booking_transitions(from_status,to_status,actor) values
('awaiting_provider','confirmed','professional'),
('awaiting_provider','cancelled','customer'),('awaiting_provider','cancelled','professional'),
('confirmed','on_the_way','professional'),('confirmed','cancelled','customer'),
('confirmed','cancelled','professional'),('confirmed','no_show','customer'),
('on_the_way','arrived','professional'),('arrived','work_started','professional'),
('arrived','no_show','customer'),('work_started','work_completed','professional'),
('correction_requested','work_completed','professional'),
('work_completed','customer_confirmed','customer'),('work_completed','customer_confirmed','system'),
('work_completed','correction_requested','customer'),
('work_completed','disputed','customer'),('work_completed','disputed','professional'),
('correction_requested','disputed','customer'),('correction_requested','disputed','professional'),
('no_show','disputed','customer'),('no_show','disputed','professional'),
('customer_confirmed','reviewed','system'),('disputed','resolved','resolution');

create function public.booking_address(p_booking_id uuid)
returns table(label text,line text,landmark text,point extensions.geography(Point,4326))
language plpgsql stable security definer set search_path='' as $$
declare v_booking public.bookings%rowtype; v_owner uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select * into v_booking from public.bookings where id=p_booking_id;
  if not found then raise exception 'booking not found' using errcode='P0002'; end if;
  select owner_id into v_owner from public.professional_profiles where id=v_booking.professional_id;
  if auth.uid()<>v_booking.customer_id and
    (auth.uid()<>v_owner or (v_booking.closed_at is not null and
      v_booking.closed_at+interval '7 days'<now())) then
    raise exception 'address access denied' using errcode='42501'; end if;
  return query select a.label,a.line,a.landmark,a.point from public.addresses a
    where a.id=v_booking.address_id and a.owner_id=v_booking.customer_id;
end;
$$;
revoke all on function public.booking_address(uuid) from public,anon;
grant execute on function public.booking_address(uuid) to authenticated;

create function public.accept_quote(p_quote_id uuid,p_idempotency_key text) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_req public.service_requests%rowtype;
  v_quote public.quotations%rowtype; v_existing public.bookings%rowtype;
  v_request_id uuid; v_address uuid; v_owner uuid; v_snapshot jsonb; v_id uuid; v_other record;
begin
  if v_uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if length(coalesce(p_idempotency_key,'')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode='22023'; end if;
  select request_id into v_request_id from public.quotations where id=p_quote_id;
  if v_request_id is null then raise exception 'quote not found' using errcode='P0002'; end if;
  select * into v_req from public.service_requests where id=v_request_id for update;
  if v_req.customer_id<>v_uid then raise exception 'request customer required' using errcode='42501'; end if;
  select * into v_existing from public.bookings where customer_id=v_uid and accept_idempotency_key=p_idempotency_key;
  if found then
    if v_existing.quotation_id<>p_quote_id then raise exception 'idempotency key reused for another quote' using errcode='23505'; end if;
    return v_existing.id;
  end if;
  select * into v_existing from public.bookings where request_id=v_req.id;
  if found then
    if v_existing.quotation_id=p_quote_id then return v_existing.id; end if;
    raise exception 'request already booked' using errcode='23505';
  end if;
  select * into v_quote from public.quotations where id=p_quote_id for update;
  if v_req.status not in ('open','quoted') or v_quote.status<>'sent' or v_quote.expires_at<=now()
    or v_req.expires_at<=now() or v_quote.request_id<>v_req.id then
    raise exception 'quote not available' using errcode='22023'; end if;
  select p.owner_id into v_owner from public.professional_profiles p where p.id=v_quote.professional_id;
  if v_owner=v_uid then raise exception 'self booking denied' using errcode='42501'; end if;
  select rp.address_id into v_address from public.request_private rp
    join public.addresses a on a.id=rp.address_id
    where rp.request_id=v_req.id and a.owner_id=v_uid and a.deleted_at is null;
  if v_address is null then raise exception 'booking address unavailable' using errcode='22023'; end if;
  if not exists(select 1 from public.quotation_transitions where from_status='sent'
    and to_status='accepted' and actor='customer') or
    not exists(select 1 from public.request_transitions where from_status=v_req.status
      and to_status='selected' and actor='customer') then
    raise exception 'invalid acceptance transition' using errcode='22023'; end if;
  select jsonb_build_object('quote_id',v_quote.id,'message',v_quote.message,
    'visit_fee_kobo',v_quote.visit_fee_kobo,'transport_fee_kobo',v_quote.transport_fee_kobo,
    'total_kobo',v_quote.total_kobo,'deposit_kobo',v_quote.deposit_kobo,
    'payment_mode',v_quote.payment_mode,'items',coalesce(jsonb_agg(to_jsonb(i)
      - 'created_at' - 'updated_at') filter(where i.id is not null),'[]'::jsonb))
  into v_snapshot from public.quotation_items i where i.quotation_id=v_quote.id;
  insert into public.bookings(customer_id,professional_id,request_id,quotation_id,quote_snapshot,
    scheduled_window,address_id,payment_mode,amount_kobo,deposit_kobo,accept_idempotency_key)
  values(v_uid,v_quote.professional_id,v_req.id,v_quote.id,v_snapshot,
    v_quote.proposed_window,v_address,v_quote.payment_mode,v_quote.total_kobo,
    v_quote.deposit_kobo,p_idempotency_key) returning id into v_id;
  update public.quotations set status='accepted' where id=v_quote.id;
  insert into public.quotation_events(quotation_id,from_status,to_status,actor_id,reason)
  values(v_quote.id,'sent','accepted',v_uid,'Customer accepted quote');
  for v_other in select id,professional_id from public.quotations
    where request_id=v_req.id and id<>v_quote.id and status='sent' for update loop
    if not exists(select 1 from public.quotation_transitions where from_status='sent'
      and to_status='declined' and actor='system') then
      raise exception 'invalid other quote transition' using errcode='22023'; end if;
    update public.quotations set status='declined' where id=v_other.id;
    insert into public.quotation_events(quotation_id,from_status,to_status,actor_id,reason)
    values(v_other.id,'sent','declined',null,'Another quote was accepted');
    perform app_private.enqueue_service_notice(
      (select owner_id from public.professional_profiles where id=v_other.professional_id),
      'quote.declined',v_other.id);
  end loop;
  update public.service_requests set status='selected' where id=v_req.id;
  insert into public.request_events(request_id,from_status,to_status,actor_id,reason)
  values(v_req.id,v_req.status,'selected',v_uid,'Customer accepted quote');
  insert into public.booking_events(booking_id,to_status,actor_id,reason)
  values(v_id,'awaiting_provider',v_uid,'Quote accepted; booking created');
  perform app_private.enqueue_service_notice(v_owner,'booking.awaiting_provider',v_id);
  perform app_private.enqueue_service_notice(v_uid,'booking.awaiting_provider',v_id);
  return v_id;
end;
$$;
revoke all on function public.accept_quote(uuid,text) from public,anon;
grant execute on function public.accept_quote(uuid,text) to authenticated;

create function public.booking_transition(p_booking_id uuid,p_to public.booking_status,
  p_reason text,p_metadata jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_row public.bookings%rowtype; v_owner uuid; v_actor public.service_actor;
  v_event_id uuid; v_request public.service_requests%rowtype; v_request_to public.request_status;
  v_after jsonb;
begin
  select * into v_row from public.bookings where id=p_booking_id for update;
  if not found then raise exception 'booking not found' using errcode='P0002'; end if;
  select owner_id into v_owner from public.professional_profiles where id=v_row.professional_id;
  if auth.uid()=v_row.customer_id then v_actor:='customer';
  elsif auth.uid()=v_owner then v_actor:='professional';
  elsif auth.uid() is not null and app_private.has_staff_role('resolution') then v_actor:='resolution';
  elsif auth.role()='service_role' or session_user='postgres' then v_actor:='system';
  else raise exception 'booking party or system required' using errcode='42501'; end if;
  if not exists(select 1 from public.booking_transitions t where t.from_status=v_row.status
    and t.to_status=p_to and t.actor=v_actor) then
    raise exception 'invalid booking transition' using errcode='22023'; end if;
  if p_metadata is null or jsonb_typeof(p_metadata)<>'object' or length(p_metadata::text)>4000 then
    raise exception 'invalid event metadata' using errcode='22023'; end if;
  if p_to='confirmed' and v_row.payment_mode<>'pay_on_completion' and v_row.payment_state<>'paid' then
    raise exception 'verified payment required' using errcode='42501'; end if;
  if p_to='cancelled' and v_row.payment_state='paid' then
    raise exception 'refund workflow required before cancellation' using errcode='42501'; end if;
  if p_to='no_show' and upper(v_row.scheduled_window)+interval '30 minutes'>now() then
    raise exception 'no-show grace period not elapsed' using errcode='22023'; end if;
  if p_to='customer_confirmed' and v_actor='system' and
    (v_row.work_completed_at is null or v_row.work_completed_at>now()-interval '72 hours') then
    raise exception 'auto-confirm window not elapsed' using errcode='22023'; end if;
  if p_to='disputed' and length(trim(coalesce(p_reason,'')))<10 then
    raise exception 'dispute reason required' using errcode='22023'; end if;
  if p_to='resolved' and length(trim(coalesce(p_reason,'')))<10 then
    raise exception 'resolution reason required' using errcode='22023'; end if;
  if p_to='reviewed' and not exists(select 1 from public.booking_reviews where booking_id=p_booking_id
    and reviewer_id=v_row.customer_id) then
    raise exception 'verified review required' using errcode='22023'; end if;
  update public.bookings set status=p_to,
    work_completed_at=case when p_to='work_completed' then now() else work_completed_at end,
    closed_at=case when p_to in ('customer_confirmed','cancelled','resolved') then now() else closed_at end
  where id=p_booking_id;
  insert into public.booking_events(booking_id,from_status,to_status,actor_id,reason,metadata)
  values(p_booking_id,v_row.status,p_to,auth.uid(),p_reason,p_metadata) returning id into v_event_id;
  if p_to='disputed' then
    insert into public.service_disputes(booking_id,opened_by,reason)
    values(p_booking_id,auth.uid(),p_reason);
  elsif p_to='resolved' then
    update public.service_disputes set status='resolved',decided_by=auth.uid(),decided_at=now()
    where booking_id=p_booking_id and status='open';
    if not found then raise exception 'open dispute required' using errcode='22023'; end if;
    select to_jsonb(b) into v_after from public.bookings b where b.id=p_booking_id;
    perform public.log_audit('booking.resolve','bookings',p_booking_id,to_jsonb(v_row),v_after,p_reason);
  end if;
  if p_to in ('confirmed','work_started','customer_confirmed','cancelled','disputed','resolved') then
    v_request_to:=case p_to when 'confirmed' then 'booked'::public.request_status
      when 'work_started' then 'in_progress'::public.request_status
      when 'customer_confirmed' then 'completed'::public.request_status
      when 'cancelled' then 'cancelled'::public.request_status
      when 'disputed' then 'disputed'::public.request_status
      else 'resolved'::public.request_status end;
    select * into v_request from public.service_requests where id=v_row.request_id for update;
    if not exists(select 1 from public.request_transitions t where t.from_status=v_request.status
      and t.to_status=v_request_to and t.actor=case when p_to='work_started' then 'professional'::public.service_actor
        when p_to in ('customer_confirmed','cancelled','disputed','resolved') then v_actor
        else 'system'::public.service_actor end) then
      raise exception 'invalid linked request transition' using errcode='22023'; end if;
    update public.service_requests set status=v_request_to where id=v_request.id;
    insert into public.request_events(request_id,from_status,to_status,actor_id,reason)
    values(v_request.id,v_request.status,v_request_to,auth.uid(),'Linked booking state');
  end if;
  perform app_private.enqueue_service_notice(v_row.customer_id,'booking.'||p_to::text,p_booking_id);
  perform app_private.enqueue_service_notice(v_owner,'booking.'||p_to::text,p_booking_id);
  return v_event_id;
end;
$$;
revoke all on function public.booking_transition(uuid,public.booking_status,text,jsonb) from public,anon;
grant execute on function public.booking_transition(uuid,public.booking_status,text,jsonb) to authenticated,service_role;
