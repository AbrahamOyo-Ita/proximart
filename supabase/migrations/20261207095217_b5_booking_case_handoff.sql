-- B5: hand the booking state machine's case and review edges to the Resolution Centre
-- and reviews, and retire the interim B3 tables they replace.
--
-- * disputed is entered only through open_dispute, and resolved only through
--   decide_dispute. public.booking_transition refuses both.
-- * reviewed requires a row in public.reviews (was booking_reviews).
-- * service_disputes, booking_reviews and their RPCs are dropped. The guard below
--   stops the migration if either table holds data, so nothing is silently lost.

do $$
begin
  if exists (select 1 from public.service_disputes) or exists (select 1 from public.booking_reviews) then
    raise exception 'service_disputes or booking_reviews has rows; migrate them to disputes/reviews first';
  end if;
end;
$$;

-- Internal: validate one booking move for a known actor, apply it with its linked
-- request move, and write the events and notices. Callers resolve and authorise the actor.
create function app_private.apply_booking_transition(p_booking_id uuid, p_to public.booking_status,
  p_actor public.service_actor, p_reason text, p_metadata jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.bookings%rowtype; v_owner uuid; v_event_id uuid;
  v_request public.service_requests%rowtype; v_request_to public.request_status;
begin
  select * into v_row from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'booking not found' using errcode = 'P0002'; end if;
  select owner_id into v_owner from public.professional_profiles where id = v_row.professional_id;
  if not exists (select 1 from public.booking_transitions t where t.from_status = v_row.status
    and t.to_status = p_to and t.actor = p_actor) then
    raise exception 'invalid booking transition' using errcode = '22023'; end if;
  if p_metadata is null or jsonb_typeof(p_metadata) <> 'object' or length(p_metadata::text) > 4000 then
    raise exception 'invalid event metadata' using errcode = '22023'; end if;
  if p_to = 'confirmed' and v_row.payment_mode <> 'pay_on_completion' and v_row.payment_state <> 'paid' then
    raise exception 'verified payment required' using errcode = '42501'; end if;
  if p_to = 'cancelled' and v_row.payment_state = 'paid' then
    raise exception 'refund workflow required before cancellation' using errcode = '42501'; end if;
  if p_to = 'no_show' and upper(v_row.scheduled_window) + interval '30 minutes' > now() then
    raise exception 'no-show grace period not elapsed' using errcode = '22023'; end if;
  if p_to = 'customer_confirmed' and p_actor = 'system' and
    (v_row.work_completed_at is null or v_row.work_completed_at > now() - interval '72 hours') then
    raise exception 'auto-confirm window not elapsed' using errcode = '22023'; end if;
  if p_to in ('disputed', 'resolved') and length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'case reason required' using errcode = '22023'; end if;
  if p_to = 'reviewed' and not exists (select 1 from public.reviews r where r.booking_id = p_booking_id
    and r.author_id = v_row.customer_id and r.direction = 'customer_to_provider') then
    raise exception 'verified review required' using errcode = '22023'; end if;

  update public.bookings set status = p_to,
    work_completed_at = case when p_to = 'work_completed' then now() else work_completed_at end,
    closed_at = case when p_to in ('customer_confirmed', 'cancelled', 'resolved') then now() else closed_at end
  where id = p_booking_id;
  insert into public.booking_events(booking_id, from_status, to_status, actor_id, reason, metadata)
  values (p_booking_id, v_row.status, p_to, auth.uid(), p_reason, p_metadata) returning id into v_event_id;

  if p_to in ('confirmed', 'work_started', 'customer_confirmed', 'cancelled', 'disputed', 'resolved') then
    v_request_to := case p_to when 'confirmed' then 'booked'::public.request_status
      when 'work_started' then 'in_progress'::public.request_status
      when 'customer_confirmed' then 'completed'::public.request_status
      when 'cancelled' then 'cancelled'::public.request_status
      when 'disputed' then 'disputed'::public.request_status
      else 'resolved'::public.request_status end;
    select * into v_request from public.service_requests where id = v_row.request_id for update;
    if not exists (select 1 from public.request_transitions t where t.from_status = v_request.status
      and t.to_status = v_request_to and t.actor = case when p_to = 'work_started' then 'professional'::public.service_actor
        when p_to in ('customer_confirmed', 'cancelled', 'disputed', 'resolved') then p_actor
        else 'system'::public.service_actor end) then
      raise exception 'invalid linked request transition' using errcode = '22023'; end if;
    update public.service_requests set status = v_request_to where id = v_request.id;
    insert into public.request_events(request_id, from_status, to_status, actor_id, reason)
    values (v_request.id, v_request.status, v_request_to, auth.uid(), 'Linked booking state');
  end if;
  perform app_private.enqueue_service_notice(v_row.customer_id, 'booking.' || p_to::text, p_booking_id);
  perform app_private.enqueue_service_notice(v_owner, 'booking.' || p_to::text, p_booking_id);
  return v_event_id;
end;
$$;
revoke all on function app_private.apply_booking_transition(uuid, public.booking_status,
  public.service_actor, text, jsonb) from public, anon, authenticated;

create or replace function public.booking_transition(p_booking_id uuid, p_to public.booking_status,
  p_reason text, p_metadata jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.bookings%rowtype; v_owner uuid; v_actor public.service_actor;
begin
  select * into v_row from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'booking not found' using errcode = 'P0002'; end if;
  select owner_id into v_owner from public.professional_profiles where id = v_row.professional_id;
  if auth.uid() = v_row.customer_id then v_actor := 'customer';
  elsif auth.uid() = v_owner then v_actor := 'professional';
  elsif auth.uid() is not null and app_private.has_staff_role('resolution') then v_actor := 'resolution';
  elsif auth.role() = 'service_role' or session_user = 'postgres' then v_actor := 'system';
  else raise exception 'booking party or system required' using errcode = '42501'; end if;
  if p_to in ('disputed', 'resolved') then
    raise exception 'cases are opened and decided in the Resolution Centre' using errcode = '22023'; end if;
  return app_private.apply_booking_transition(p_booking_id, p_to, v_actor, p_reason, p_metadata);
end;
$$;

drop function public.assign_service_dispute(uuid, uuid, text);
drop function public.read_service_dispute(uuid, text);
drop table public.service_disputes;
drop table public.booking_reviews;
drop type public.service_dispute_status;
