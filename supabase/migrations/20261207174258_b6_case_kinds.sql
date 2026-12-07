-- B6: the Resolution Centre, reviews, chat and calls now cover orders, rentals and space
-- bookings as well as service bookings, and refund decisions link to verified payments.
--
-- Shared helpers describe any transaction kind once:
--   app_private.txn(kind, id)            parties, status and listing of a transaction (row locked)
--   app_private.txn_move(kind, id, ...)  apply disputed/resolved through that kind's state machine
--   app_private.txn_hold(kind, id, case) set or clear the settlement hold
-- B5 functions are replaced with create or replace; their signatures do not change.
-- Bill purchases (Proximart Pay) are not built, so that kind still returns 0A000.

alter table public.disputes
  add column order_id uuid unique references public.orders(id) on delete restrict,
  add column rental_booking_id uuid unique references public.rental_bookings(id) on delete restrict,
  add column space_booking_id uuid unique references public.space_bookings(id) on delete restrict,
  drop constraint disputes_typed_link,
  add constraint disputes_typed_link check (num_nonnulls(booking_id, order_id, rental_booking_id, space_booking_id) = 1
    and case transaction_kind when 'booking' then booking_id is not null when 'order' then order_id is not null
      when 'rental' then rental_booking_id is not null when 'space_booking' then space_booking_id is not null
      else false end);

alter table public.reviews
  add column order_id uuid references public.orders(id) on delete restrict,
  add column rental_booking_id uuid references public.rental_bookings(id) on delete restrict,
  add column space_booking_id uuid references public.space_bookings(id) on delete restrict,
  add column store_id uuid references public.stores(id) on delete restrict,
  add column used_item_id uuid references public.used_items(id) on delete restrict,
  add column rental_item_id uuid references public.rental_items(id) on delete restrict,
  add column space_id uuid references public.spaces(id) on delete restrict,
  drop constraint reviews_typed_link,
  drop constraint reviews_public_ratings;
alter table public.reviews alter column transaction_id
  set expression as (coalesce(booking_id, order_id, rental_booking_id, space_booking_id));
alter table public.reviews
  add constraint reviews_typed_link check (num_nonnulls(booking_id, order_id, rental_booking_id, space_booking_id) = 1
    and case transaction_kind when 'booking' then booking_id is not null when 'order' then order_id is not null
      when 'rental' then rental_booking_id is not null when 'space_booking' then space_booking_id is not null
      else false end),
  add constraint reviews_public_ratings check (direction <> 'customer_to_provider' or (
    num_nonnulls(professional_id, store_id, used_item_id, rental_item_id, space_id) = 1
    and rating_quality is not null and rating_communication is not null
    and rating_punctuality is not null and rating_value is not null));
create index reviews_order on public.reviews(order_id) where order_id is not null;
create index reviews_rental on public.reviews(rental_booking_id) where rental_booking_id is not null;
create index reviews_space_booking on public.reviews(space_booking_id) where space_booking_id is not null;
create index reviews_store on public.reviews(store_id) where store_id is not null;
create index reviews_used_item on public.reviews(used_item_id) where used_item_id is not null;
create index reviews_rental_item on public.reviews(rental_item_id) where rental_item_id is not null;
create index reviews_space on public.reviews(space_id) where space_id is not null;

alter table public.conversations
  add column order_id uuid references public.orders(id) on delete restrict,
  add column rental_booking_id uuid references public.rental_bookings(id) on delete restrict,
  add column space_booking_id uuid references public.space_bookings(id) on delete restrict,
  drop constraint conversations_typed_context,
  add constraint conversations_typed_context check (num_nonnulls(request_id, booking_id, order_id,
    rental_booking_id, space_booking_id) = 1 and case context_type
    when 'service_request' then request_id = context_id when 'booking' then booking_id = context_id
    when 'order' then order_id = context_id when 'rental' then rental_booking_id = context_id
    when 'space' then space_booking_id = context_id else false end);
create index conversations_order on public.conversations(order_id) where order_id is not null;
create index conversations_rental on public.conversations(rental_booking_id) where rental_booking_id is not null;
create index conversations_space_booking on public.conversations(space_booking_id) where space_booking_id is not null;

-- ---------- Transaction helpers ----------

create function app_private.txn(p_kind public.transaction_kind, p_id uuid,
  out customer_id uuid, out provider_id uuid, out status text, out closed_at timestamptz,
  out professional_id uuid, out store_id uuid, out used_item_id uuid, out rental_item_id uuid, out space_id uuid)
language plpgsql security definer set search_path = '' as $$
begin
  if p_kind = 'booking' then
    select b.customer_id, p.owner_id, b.status::text, b.closed_at, b.professional_id
    into customer_id, provider_id, status, closed_at, professional_id
    from public.bookings b join public.professional_profiles p on p.id = b.professional_id
    where b.id = p_id and b.deleted_at is null for update of b;
  elsif p_kind = 'order' then
    select o.buyer_id, o.seller_id, o.status::text, o.closed_at, o.store_id,
      case when o.store_id is null then (select i.used_item_id from public.order_items i
        where i.order_id = o.id and i.used_item_id is not null order by i.created_at limit 1) end
    into customer_id, provider_id, status, closed_at, store_id, used_item_id
    from public.orders o where o.id = p_id and o.deleted_at is null for update;
  elsif p_kind = 'rental' then
    select r.renter_id, r.owner_id, r.status::text, r.closed_at, r.rental_item_id
    into customer_id, provider_id, status, closed_at, rental_item_id
    from public.rental_bookings r where r.id = p_id for update;
  elsif p_kind = 'space_booking' then
    select s.guest_id, s.owner_id, s.status::text, s.closed_at, s.space_id
    into customer_id, provider_id, status, closed_at, space_id
    from public.space_bookings s where s.id = p_id for update;
  else
    raise exception '% is not available yet', p_kind using errcode = '0A000';
  end if;
end;
$$;
revoke all on function app_private.txn(public.transaction_kind, uuid) from public, anon, authenticated;

-- p_side: customer, provider, resolution or system.
create function app_private.txn_move(p_kind public.transaction_kind, p_id uuid, p_to text, p_side text,
  p_reason text, p_metadata jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_kind = 'booking' then
    perform app_private.apply_booking_transition(p_id, p_to::public.booking_status,
      (case p_side when 'provider' then 'professional' else p_side end)::public.service_actor, p_reason, p_metadata);
  elsif p_kind = 'order' then
    perform app_private.apply_order_transition(p_id, p_to::public.order_status, p_side::public.trade_actor, p_reason, p_metadata);
  elsif p_kind = 'rental' then
    perform app_private.apply_rental_transition(p_id, p_to::public.rental_status, p_side::public.trade_actor, p_reason, p_metadata);
  elsif p_kind = 'space_booking' then
    perform app_private.apply_space_transition(p_id, p_to::public.space_booking_status, p_side::public.trade_actor,
      p_reason, p_metadata);
  else raise exception '% is not available yet', p_kind using errcode = '0A000'; end if;
end;
$$;
revoke all on function app_private.txn_move(public.transaction_kind, uuid, text, text, text, jsonb) from public, anon, authenticated;

-- Set the hold for a case, or (p_dispute_id null) release it if p_release_for holds it.
create function app_private.txn_hold(p_kind public.transaction_kind, p_id uuid, p_dispute_id uuid,
  p_release_for uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_kind = 'booking' then
    update public.bookings set settlement_hold = p_dispute_id is not null, settlement_hold_dispute_id = p_dispute_id
    where id = p_id and (p_dispute_id is not null or settlement_hold_dispute_id = p_release_for);
  elsif p_kind = 'order' then
    update public.orders set settlement_hold = p_dispute_id is not null, settlement_hold_dispute_id = p_dispute_id
    where id = p_id and (p_dispute_id is not null or settlement_hold_dispute_id = p_release_for);
  elsif p_kind = 'rental' then
    update public.rental_bookings set settlement_hold = p_dispute_id is not null, settlement_hold_dispute_id = p_dispute_id
    where id = p_id and (p_dispute_id is not null or settlement_hold_dispute_id = p_release_for);
  elsif p_kind = 'space_booking' then
    update public.space_bookings set settlement_hold = p_dispute_id is not null, settlement_hold_dispute_id = p_dispute_id
    where id = p_id and (p_dispute_id is not null or settlement_hold_dispute_id = p_release_for);
  end if;
end;
$$;
revoke all on function app_private.txn_hold(public.transaction_kind, uuid, uuid, uuid) from public, anon, authenticated;

create function app_private.dispute_txn_id(p_dispute public.disputes) returns uuid
language sql immutable set search_path = '' as $$
  select coalesce(p_dispute.booking_id, p_dispute.order_id, p_dispute.rental_booking_id, p_dispute.space_booking_id);
$$;
revoke all on function app_private.dispute_txn_id(public.disputes) from public, anon, authenticated;

-- ---------- Disputes ----------

create or replace function public.open_dispute(p_transaction_kind public.transaction_kind,
  p_transaction_id uuid, p_issue public.dispute_issue,
  p_desired_outcome public.dispute_desired_outcome, p_description text,
  p_idempotency_key text, p_evidence jsonb default '[]'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_t record; v_side text; v_respondent uuid; v_id uuid; v_ref text;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if length(coalesce(p_idempotency_key, '')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode = '22023'; end if;
  select id into v_id from public.disputes where claimant_id = v_uid
    and open_idempotency_key = p_idempotency_key;
  if v_id is not null then return v_id; end if;
  if p_transaction_kind not in ('booking', 'order', 'rental', 'space_booking') then
    raise exception 'disputes for % are not available yet', p_transaction_kind using errcode = '0A000'; end if;
  if length(trim(coalesce(p_description, ''))) not between 30 and 2000 then
    raise exception 'description must be 30 to 2000 characters' using errcode = '22023'; end if;
  select * into v_t from app_private.txn(p_transaction_kind, p_transaction_id);
  if v_t.customer_id is null then raise exception '% not found', p_transaction_kind using errcode = 'P0002'; end if;
  if v_uid = v_t.customer_id then v_side := 'customer'; v_respondent := v_t.provider_id;
  elsif v_uid = v_t.provider_id then v_side := 'provider'; v_respondent := v_t.customer_id;
  else raise exception 'transaction party required' using errcode = '42501'; end if;
  if exists (select 1 from public.disputes d where d.transaction_kind = p_transaction_kind
    and app_private.dispute_txn_id(d) = p_transaction_id) then
    raise exception 'this % already has a case', replace(p_transaction_kind::text, '_', ' ') using errcode = '23505'; end if;

  v_ref := 'RC-' || to_char(now() at time zone 'Africa/Lagos', 'YYYY') || '-' ||
    lpad(nextval('public.dispute_reference_seq')::text, 6, '0');
  insert into public.disputes(reference, transaction_kind, booking_id, order_id, rental_booking_id, space_booking_id,
    claimant_id, respondent_id, issue, desired_outcome, description, response_due_at, decision_due_at,
    open_idempotency_key)
  values (v_ref, p_transaction_kind,
    case when p_transaction_kind = 'booking' then p_transaction_id end,
    case when p_transaction_kind = 'order' then p_transaction_id end,
    case when p_transaction_kind = 'rental' then p_transaction_id end,
    case when p_transaction_kind = 'space_booking' then p_transaction_id end,
    v_uid, v_respondent, p_issue, p_desired_outcome, trim(p_description),
    now() + interval '48 hours', now() + interval '48 hours' + interval '7 days', p_idempotency_key)
  returning id into v_id;
  insert into public.dispute_events(dispute_id, from_status, to_status, actor_id, reason)
  values (v_id, null, 'awaiting_response', v_uid, 'Case opened');
  -- Validates the edge for this party in the transaction's own state machine.
  perform app_private.txn_move(p_transaction_kind, p_transaction_id, 'disputed', v_side,
    'Case ' || v_ref || ' opened', jsonb_build_object('dispute_id', v_id));
  perform app_private.txn_hold(p_transaction_kind, p_transaction_id, v_id);
  update public.deposit_claims set status = 'disputed'
  where status = 'submitted' and ((p_transaction_kind = 'rental' and rental_booking_id = p_transaction_id)
    or (p_transaction_kind = 'space_booking' and space_booking_id = p_transaction_id));
  perform app_private.add_dispute_evidence_rows(v_id, v_uid, coalesce(p_evidence, '[]'::jsonb));
  perform app_private.enqueue_service_notice(v_respondent, 'dispute.opened', v_id);
  return v_id;
end;
$$;

create or replace function public.decide_dispute(p_dispute_id uuid, p_outcome public.dispute_outcome,
  p_refund_amount_kobo bigint, p_integrity_points smallint, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_row public.disputes%rowtype; v_t record; v_txn uuid;
  v_decision uuid; v_committed bigint; v_points smallint := coalesce(p_integrity_points, 0);
  v_refund bigint := coalesce(p_refund_amount_kobo, 0); v_pay public.payments%rowtype; v_payment uuid;
begin
  select * into v_row from public.disputes where id = p_dispute_id for update;
  if not found then raise exception 'case not found' using errcode = 'P0002'; end if;
  if v_uid is null or not app_private.has_staff_role('resolution') or v_row.assigned_to is distinct from v_uid then
    raise exception 'assigned resolution officer required' using errcode = '42501'; end if;
  if v_row.status <> 'under_review' then
    raise exception 'case is not ready for a decision' using errcode = '22023'; end if;
  if length(trim(coalesce(p_reason, ''))) < 30 then
    raise exception 'written reasons of at least 30 characters required' using errcode = '22023'; end if;
  if v_points not between -20 and 0 then
    raise exception 'integrity points must be between -20 and 0' using errcode = '22023'; end if;
  if p_outcome = 'no_action' and (v_points <> 0 or v_refund <> 0) then
    raise exception 'no action cannot carry a refund or score event' using errcode = '22023'; end if;
  if p_outcome = 'score_adjustment' and v_points = 0 then
    raise exception 'score adjustment needs points' using errcode = '22023'; end if;
  v_txn := app_private.dispute_txn_id(v_row);
  select * into v_t from app_private.txn(v_row.transaction_kind, v_txn);
  if p_outcome in ('partial_refund', 'full_refund') then
    if v_row.claimant_id <> v_t.customer_id then
      raise exception 'refunds go to the paying customer' using errcode = '22023'; end if;
    v_payment := app_private.live_payment(v_row.transaction_kind, v_txn);
    if v_payment is null then
      raise exception 'no verified payment to refund' using errcode = '22023'; end if;
    select * into v_pay from public.payments where id = v_payment for update;
    select coalesce((select sum(amount_kobo) from public.refunds where payment_id = v_payment
        and status in ('requested', 'approved', 'processing', 'succeeded')), 0) +
      coalesce((select sum(amount_kobo) from public.refund_requests where payment_id = v_payment
        and status = 'pending'), 0)
    into v_committed;
    if (p_outcome = 'full_refund' and v_refund <> v_pay.amount_kobo - v_committed) or
      (p_outcome = 'partial_refund' and (v_refund <= 0 or v_refund >= v_pay.amount_kobo - v_committed)) then
      raise exception 'refund amount does not match the outcome' using errcode = '22023'; end if;
  elsif v_refund <> 0 then
    raise exception 'only refund outcomes carry an amount' using errcode = '22023';
  end if;

  insert into public.dispute_decisions(dispute_id, officer_id, outcome, refund_amount_kobo,
    integrity_points, reason)
  values (p_dispute_id, v_uid, p_outcome, v_refund, v_points, p_reason) returning id into v_decision;
  if v_refund > 0 then
    insert into public.refund_requests(dispute_id, booking_id, payment_id, amount_kobo, requested_by, reason)
    values (p_dispute_id, v_row.booking_id, v_payment, v_refund, v_uid, 'Resolution decision ' || v_row.reference);
  end if;
  if v_points < 0 then
    perform app_private.record_integrity_event(v_row.respondent_id, 'confirmed_complaint', v_points,
      'Confirmed complaint in case ' || v_row.reference, 'dispute', p_dispute_id, v_uid);
  elsif p_outcome = 'warning' then
    perform app_private.record_integrity_event(v_row.respondent_id, 'warning', 0::smallint,
      'Warning issued in case ' || v_row.reference, 'dispute', p_dispute_id, v_uid);
  end if;
  perform app_private.set_dispute_status(p_dispute_id, 'under_review', 'decided', 'resolution', p_reason);
  perform app_private.txn_move(v_row.transaction_kind, v_txn, 'resolved', 'resolution', p_reason,
    jsonb_build_object('dispute_id', p_dispute_id, 'decision_id', v_decision));
  perform public.log_audit('dispute.decide', 'disputes', p_dispute_id, to_jsonb(v_row),
    (select to_jsonb(d) from public.disputes d where d.id = p_dispute_id), p_reason);
  perform app_private.enqueue_service_notice(v_row.claimant_id, 'dispute.decided', p_dispute_id);
  perform app_private.enqueue_service_notice(v_row.respondent_id, 'dispute.decided', p_dispute_id);
  return v_decision;
end;
$$;

create or replace function public.decide_appeal(p_appeal_id uuid, p_result public.appeal_status, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_appeal public.appeals%rowtype; v_row public.disputes%rowtype;
  v_original public.dispute_decisions%rowtype; v_decision uuid;
begin
  select * into v_appeal from public.appeals where id = p_appeal_id for update;
  if not found then raise exception 'appeal not found' using errcode = 'P0002'; end if;
  select * into v_row from public.disputes where id = v_appeal.dispute_id for update;
  if v_uid is null or not app_private.has_staff_role('resolution') or v_appeal.reviewer_id is distinct from v_uid
    or v_row.assigned_to is distinct from v_uid then
    raise exception 'assigned appeal officer required' using errcode = '42501'; end if;
  if v_uid = v_appeal.original_officer_id then
    raise exception 'appeal needs a different officer' using errcode = '42501'; end if;
  if v_appeal.status <> 'pending' or v_row.status <> 'appealed' then
    raise exception 'appeal already decided' using errcode = '22023'; end if;
  if p_result not in ('upheld', 'overturned') then
    raise exception 'result must be upheld or overturned' using errcode = '22023'; end if;
  if length(trim(coalesce(p_reason, ''))) < 30 then
    raise exception 'written reasons of at least 30 characters required' using errcode = '22023'; end if;
  select * into v_original from public.dispute_decisions
  where dispute_id = v_row.id and not is_appeal_decision;
  insert into public.dispute_decisions(dispute_id, officer_id, outcome, reason, is_appeal_decision)
  values (v_row.id, v_uid, case when p_result = 'upheld' then v_original.outcome
    else 'no_action'::public.dispute_outcome end, p_reason, true) returning id into v_decision;
  update public.appeals set status = p_result, decision_reason = p_reason, decided_at = now()
  where id = p_appeal_id;
  if p_result = 'overturned' then
    if v_original.integrity_points < 0 then
      perform app_private.record_integrity_event(v_row.respondent_id, 'appeal_successful',
        (-v_original.integrity_points)::smallint, 'Appeal overturned case ' || v_row.reference,
        'dispute', v_row.id, v_uid);
    end if;
    update public.refund_requests set status = 'withdrawn', decided_by = v_uid, decided_at = now()
    where dispute_id = v_row.id and status = 'pending';
  end if;
  perform app_private.set_dispute_status(v_row.id, 'appealed', 'closed', 'resolution', p_reason);
  perform app_private.txn_hold(v_row.transaction_kind, app_private.dispute_txn_id(v_row), null, v_row.id);
  perform public.log_audit('dispute.appeal_decide', 'appeals', p_appeal_id, to_jsonb(v_appeal),
    (select to_jsonb(a) from public.appeals a where a.id = p_appeal_id), p_reason);
  perform app_private.enqueue_service_notice(v_row.claimant_id, 'dispute.appeal_decided', v_row.id);
  perform app_private.enqueue_service_notice(v_row.respondent_id, 'dispute.appeal_decided', v_row.id);
  return v_decision;
end;
$$;

create or replace function public.advance_disputes() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_row record; v_count integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  for v_row in select id from public.disputes where status = 'awaiting_response'
    and response_due_at <= now() order by response_due_at limit 200 for update skip locked loop
    perform app_private.set_dispute_status(v_row.id, 'awaiting_response', 'under_review', 'system',
      'Response window ended');
    v_count := v_count + 1;
  end loop;
  for v_row in select d.id, d.transaction_kind, app_private.dispute_txn_id(d) as txn_id from public.disputes d
    where d.status = 'decided' and d.decided_at <= now() - interval '7 days'
    order by d.decided_at limit 200 for update skip locked loop
    perform app_private.set_dispute_status(v_row.id, 'decided', 'closed', 'system', 'Appeal window ended');
    perform app_private.txn_hold(v_row.transaction_kind, v_row.txn_id, null, v_row.id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- ---------- Reviews ----------

create or replace function public.submit_review(p_transaction_kind public.transaction_kind,
  p_transaction_id uuid, p_ratings jsonb, p_body text default '', p_photos text[] default '{}',
  p_would_use_again boolean default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_t record; v_direction public.review_direction; v_subject uuid;
  v_id uuid; v_overall smallint; v_c2p boolean; v_label text;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_transaction_kind not in ('booking', 'order', 'rental', 'space_booking') then
    raise exception 'reviews for % are not available yet', p_transaction_kind using errcode = '0A000'; end if;
  select * into v_t from app_private.txn(p_transaction_kind, p_transaction_id);
  if v_t.customer_id is null then raise exception 'transaction not found' using errcode = 'P0002'; end if;
  if v_uid = v_t.customer_id then v_direction := 'customer_to_provider'; v_subject := v_t.provider_id;
  elsif v_uid = v_t.provider_id then v_direction := 'provider_to_customer'; v_subject := v_t.customer_id;
  else raise exception 'only the two parties can review' using errcode = '42501'; end if;
  if v_t.closed_at is null or not (case p_transaction_kind
    when 'booking' then v_t.status in ('customer_confirmed', 'reviewed')
    when 'order' then v_t.status = 'customer_confirmed'
    else v_t.status = 'completed' end) then
    raise exception 'reviews open once the % is confirmed complete', replace(p_transaction_kind::text, '_', ' ')
      using errcode = '22023'; end if;
  if v_t.closed_at < now() - interval '14 days' then
    raise exception 'the 14-day review window has closed' using errcode = '22023'; end if;
  if exists (select 1 from public.reviews where author_id = v_uid and transaction_kind = p_transaction_kind
    and transaction_id = p_transaction_id) then
    raise exception 'you have already reviewed this %', replace(p_transaction_kind::text, '_', ' ') using errcode = '23505'; end if;
  if jsonb_typeof(p_ratings) is distinct from 'object' then
    raise exception 'ratings required' using errcode = '22023'; end if;
  v_overall := (p_ratings ->> 'overall')::smallint;
  v_c2p := v_direction = 'customer_to_provider';
  perform app_private.assert_review_photos(p_photos, v_uid);
  insert into public.reviews(author_id, subject_user_id, direction, transaction_kind, booking_id, order_id,
    rental_booking_id, space_booking_id, professional_id, store_id, used_item_id, rental_item_id, space_id,
    rating_overall, rating_quality, rating_communication, rating_punctuality, rating_value, body, photos,
    would_use_again)
  values (v_uid, v_subject, v_direction, p_transaction_kind,
    case when p_transaction_kind = 'booking' then p_transaction_id end,
    case when p_transaction_kind = 'order' then p_transaction_id end,
    case when p_transaction_kind = 'rental' then p_transaction_id end,
    case when p_transaction_kind = 'space_booking' then p_transaction_id end,
    case when v_c2p then v_t.professional_id end, case when v_c2p then v_t.store_id end,
    case when v_c2p and v_t.store_id is null then v_t.used_item_id end,
    case when v_c2p then v_t.rental_item_id end, case when v_c2p then v_t.space_id end,
    v_overall, (p_ratings ->> 'quality')::smallint, (p_ratings ->> 'communication')::smallint,
    (p_ratings ->> 'punctuality')::smallint, (p_ratings ->> 'value')::smallint,
    trim(coalesce(p_body, '')), coalesce(p_photos, '{}'), p_would_use_again)
  returning id into v_id;
  v_label := case p_transaction_kind when 'booking' then 'Verified booking' when 'order' then 'Verified purchase'
    else 'Verified rental' end;
  if v_c2p then
    if v_overall >= 4 or v_overall <= 2 then
      perform app_private.record_integrity_event(v_subject,
        case when v_overall >= 4 then 'positive_review'::public.integrity_event_type
          else 'negative_review'::public.integrity_event_type end,
        0::smallint, v_label || ' review: ' || v_overall || ' stars', 'review', v_id, null);
    end if;
    if p_transaction_kind = 'booking' and v_t.status = 'customer_confirmed' then
      perform app_private.apply_booking_transition(p_transaction_id, 'reviewed', 'system',
        'Customer review submitted', jsonb_build_object('review_id', v_id));
    end if;
  end if;
  perform app_private.enqueue_service_notice(v_subject, 'review.received', v_id);
  return v_id;
end;
$$;

-- ---------- Chat ----------

create or replace function app_private.context_parties(p_type public.conversation_context, p_id uuid)
returns table(user_id uuid, is_customer boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_type = 'booking' then
    return query
      select b.customer_id, true from public.bookings b where b.id = p_id and b.deleted_at is null
      union all
      select p.owner_id, false from public.bookings b join public.professional_profiles p
        on p.id = b.professional_id where b.id = p_id and b.deleted_at is null;
  elsif p_type = 'service_request' then
    return query
      select r.customer_id, true from public.service_requests r where r.id = p_id
      union all
      select p.owner_id, false from public.request_invitations i
        join public.professional_profiles p on p.id = i.professional_id
      where i.request_id = p_id and p.deleted_at is null;
  elsif p_type = 'order' then
    return query
      select o.buyer_id, true from public.orders o where o.id = p_id and o.deleted_at is null
        and o.status <> 'pending_payment'
      union all
      select o.seller_id, false from public.orders o where o.id = p_id and o.deleted_at is null
        and o.status <> 'pending_payment';
  elsif p_type = 'rental' then
    return query
      select r.renter_id, true from public.rental_bookings r where r.id = p_id
      union all select r.owner_id, false from public.rental_bookings r where r.id = p_id;
  elsif p_type = 'space' then
    return query
      select s.guest_id, true from public.space_bookings s where s.id = p_id
      union all select s.owner_id, false from public.space_bookings s where s.id = p_id;
  else
    raise exception 'chat for % is not available yet', p_type using errcode = '0A000';
  end if;
end;
$$;

create or replace function public.get_or_create_conversation(p_context_type public.conversation_context,
  p_context_id uuid, p_other_user_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_low uuid; v_high uuid; v_id uuid;
  v_me_customer boolean; v_other_customer boolean;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_other_user_id is null or p_other_user_id = v_uid then
    raise exception 'another person is required' using errcode = '22023'; end if;
  select bool_or(is_customer) into v_me_customer
  from app_private.context_parties(p_context_type, p_context_id) where user_id = v_uid;
  select bool_or(is_customer) into v_other_customer
  from app_private.context_parties(p_context_type, p_context_id) where user_id = p_other_user_id;
  if v_me_customer is null or v_other_customer is null or not (v_me_customer or v_other_customer) then
    raise exception 'both people must be parties to this context' using errcode = '42501'; end if;
  if app_private.is_blocked(v_uid, p_other_user_id) then
    raise exception 'messaging is blocked between these accounts' using errcode = '42501'; end if;
  v_low := least(v_uid, p_other_user_id); v_high := greatest(v_uid, p_other_user_id);
  select id into v_id from public.conversations where context_type = p_context_type
    and context_id = p_context_id and pair_low = v_low and pair_high = v_high;
  if v_id is not null then return v_id; end if;
  perform pg_advisory_xact_lock(hashtextextended('conversation-create:' || v_uid::text, 0));
  if (select count(*) from public.conversations where created_by = v_uid
    and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too many new conversations; try again later' using errcode = '54000'; end if;
  insert into public.conversations(context_type, context_id, request_id, booking_id, order_id,
    rental_booking_id, space_booking_id, pair_low, pair_high, created_by)
  values (p_context_type, p_context_id,
    case when p_context_type = 'service_request' then p_context_id end,
    case when p_context_type = 'booking' then p_context_id end,
    case when p_context_type = 'order' then p_context_id end,
    case when p_context_type = 'rental' then p_context_id end,
    case when p_context_type = 'space' then p_context_id end, v_low, v_high, v_uid)
  on conflict (context_type, context_id, pair_low, pair_high) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.conversations where context_type = p_context_type
      and context_id = p_context_id and pair_low = v_low and pair_high = v_high;
    return v_id;
  end if;
  insert into public.conversation_members(conversation_id, user_id)
  values (v_id, v_uid), (v_id, p_other_user_id);
  return v_id;
end;
$$;

-- The transaction behind a conversation (a request thread maps to its booking, if any).
create function app_private.conversation_txn(p_conversation_id uuid,
  out kind public.transaction_kind, out txn_id uuid)
language sql stable security definer set search_path = '' as $$
  select case when c.order_id is not null then 'order'::public.transaction_kind
      when c.rental_booking_id is not null then 'rental'::public.transaction_kind
      when c.space_booking_id is not null then 'space_booking'::public.transaction_kind
      else 'booking'::public.transaction_kind end,
    coalesce(c.order_id, c.rental_booking_id, c.space_booking_id, c.booking_id,
      (select b.id from public.bookings b where b.request_id = c.request_id limit 1))
  from public.conversations c where c.id = p_conversation_id;
$$;
revoke all on function app_private.conversation_txn(uuid) from public, anon, authenticated;

create or replace function app_private.conversation_has_open_dispute(p_conversation_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from app_private.conversation_txn(p_conversation_id) t
    join public.disputes d on d.transaction_kind = t.kind and app_private.dispute_txn_id(d) = t.txn_id
    where d.status <> 'closed');
$$;

create or replace function app_private.call_allowed(p_conversation_id uuid, p_caller uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_other uuid; v_kind public.transaction_kind; v_txn uuid; v_status text; v_closed timestamptz;
begin
  if p_caller is null or not coalesce((select enabled from public.feature_flags
    where key = 'live_calling' and city_id is null), false) then
    return false; end if;
  if not exists (select 1 from public.conversation_members where conversation_id = p_conversation_id
    and user_id = p_caller and left_at is null) then
    return false; end if;
  select user_id into v_other from public.conversation_members
  where conversation_id = p_conversation_id and user_id <> p_caller and left_at is null;
  if v_other is null or app_private.is_blocked(p_caller, v_other) then return false; end if;
  if not coalesce((select allow_calls from public.communication_preferences where user_id = p_caller), true)
    or not coalesce((select allow_calls from public.communication_preferences where user_id = v_other), true) then
    return false; end if;
  v_kind := (select t.kind from app_private.conversation_txn(p_conversation_id) t);
  v_txn := (select t.txn_id from app_private.conversation_txn(p_conversation_id) t);
  if v_txn is null then return false; end if;
  if v_kind = 'booking' then
    select status::text, closed_at into v_status, v_closed from public.bookings where id = v_txn and deleted_at is null;
    return v_status in ('confirmed', 'on_the_way', 'arrived', 'work_started', 'work_completed',
        'correction_requested', 'disputed')
      or (v_status in ('customer_confirmed', 'reviewed', 'resolved') and v_closed > now() - interval '7 days');
  elsif v_kind = 'order' then
    select status::text, closed_at into v_status, v_closed from public.orders where id = v_txn;
    return v_status in ('awaiting_seller', 'confirmed', 'preparing', 'ready_for_pickup', 'sent', 'delivered', 'disputed')
      or (v_status in ('customer_confirmed', 'resolved') and v_closed > now() - interval '7 days');
  elsif v_kind = 'rental' then
    select status::text, closed_at into v_status, v_closed from public.rental_bookings where id = v_txn;
    return v_status in ('approved', 'paid', 'handed_over', 'active', 'overdue', 'returned', 'deposit_claim', 'disputed')
      or (v_status in ('completed', 'resolved') and v_closed > now() - interval '7 days');
  else
    select status::text, closed_at into v_status, v_closed from public.space_bookings where id = v_txn;
    return v_status in ('approved', 'confirmed', 'checked_in', 'checked_out', 'deposit_claim', 'disputed')
      or (v_status in ('completed', 'resolved') and v_closed > now() - interval '7 days');
  end if;
end;
$$;

create or replace function public.grant_conversation_access(p_conversation_id uuid,
  p_case_type public.staff_access_case_type, p_case_id uuid, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_admin boolean; v_allowed boolean := false; v_id uuid;
  v_after jsonb;
begin
  if v_uid is null or not app_private.is_staff() then
    raise exception 'staff access required' using errcode = '42501'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'a written reason of at least 10 characters is required' using errcode = '22023'; end if;
  if not exists (select 1 from public.conversations where id = p_conversation_id) then
    raise exception 'conversation not found' using errcode = 'P0002'; end if;
  if exists (select 1 from public.conversation_members where conversation_id = p_conversation_id
    and user_id = v_uid) then
    raise exception 'staff cannot open a case on their own conversation' using errcode = '42501'; end if;
  v_admin := app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin');
  if p_case_type = 'support_case' then
    v_allowed := (v_admin or app_private.has_staff_role('support')) and exists (
      select 1 from public.support_cases s join public.conversation_members m
        on m.conversation_id = p_conversation_id and m.user_id = s.requester_id
      where s.id = p_case_id and s.status <> 'closed');
  elsif p_case_type = 'dispute' then
    v_allowed := app_private.can_access_case(p_case_id) and exists (
      select 1 from public.disputes d, app_private.conversation_txn(p_conversation_id) t
      where d.id = p_case_id and d.transaction_kind = t.kind and app_private.dispute_txn_id(d) = t.txn_id);
  elsif p_case_type = 'message_report' then
    v_allowed := (v_admin or app_private.has_staff_role('moderator')) and exists (
      select 1 from public.message_reports r where r.id = p_case_id
        and r.conversation_id = p_conversation_id and r.status = 'open');
  elsif p_case_type = 'fraud_flag' then
    v_allowed := v_admin and exists (
      select 1 from public.fraud_flags f join public.conversation_members m
        on m.conversation_id = p_conversation_id and m.user_id = f.subject_user_id
      where f.id = p_case_id and f.status in ('open', 'reviewing'));
  end if;
  if not v_allowed then
    raise exception 'no linked case authorises this access' using errcode = '42501'; end if;

  insert into public.staff_access_grants(staff_id, conversation_id, case_type, case_id, reason)
  values (v_uid, p_conversation_id, p_case_type, p_case_id, trim(p_reason)) returning id into v_id;
  select to_jsonb(g) into v_after from public.staff_access_grants g where g.id = v_id;
  perform public.log_audit('conversation.staff_access', 'conversations', p_conversation_id,
    null, v_after, p_reason);
  insert into public.messages(conversation_id, sender_id, kind, body, metadata)
  values (p_conversation_id, null, 'system',
    'A Proximart staff member opened this conversation to review a case. Their access ends in 24 hours.',
    jsonb_build_object('event', 'staff_access', 'grant_id', v_id, 'case_type', p_case_type));
  return v_id;
end;
$$;

-- ---------- Integrity Score for every kind of provider ----------
-- Sellers, rental owners and space owners now get a score from their orders, rentals and
-- stays as well. Punctuality and response stay neutral without service leads.

-- Every transaction where the user is the provider. Read-only, so a caller cannot tamper
-- with the rows the score is computed from.
create function app_private.provider_jobs(p_user_id uuid)
returns table (kind text, id uuid, customer_id uuid, completed boolean, accepted boolean,
  provider_cancelled boolean, created_at timestamptz, closed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select 'booking', b.id, b.customer_id, b.status in ('customer_confirmed', 'reviewed'),
    b.status in ('customer_confirmed', 'reviewed', 'cancelled', 'no_show', 'resolved')
      and exists (select 1 from public.booking_events e where e.booking_id = b.id and e.to_status = 'confirmed'),
    b.status = 'cancelled' and exists (select 1 from public.booking_events e
      where e.booking_id = b.id and e.to_status = 'cancelled' and e.actor_id = p_user_id),
    b.created_at, b.closed_at
  from public.bookings b join public.professional_profiles pp on pp.id = b.professional_id
  where pp.owner_id = p_user_id and pp.deleted_at is null and b.deleted_at is null
  union all
  select 'order', o.id, o.buyer_id, o.status = 'customer_confirmed',
    o.status in ('customer_confirmed', 'cancelled', 'refunded', 'resolved')
      and exists (select 1 from public.order_events e where e.order_id = o.id and e.to_status = 'confirmed'),
    o.status in ('cancelled', 'refunded') and exists (select 1 from public.order_events e
      where e.order_id = o.id and e.to_status = 'cancelled' and e.actor = 'provider'),
    o.created_at, o.closed_at
  from public.orders o where o.seller_id = p_user_id and o.deleted_at is null
  union all
  select 'rental', r.id, r.renter_id, r.status = 'completed',
    (r.status in ('completed', 'resolved') and r.handed_over_at is not null)
      or (r.status = 'cancelled' and exists (select 1 from public.rental_events e where e.rental_booking_id = r.id
        and e.to_status = 'paid')),
    r.status = 'cancelled' and exists (select 1 from public.rental_events e
      where e.rental_booking_id = r.id and e.to_status = 'cancelled' and e.actor = 'provider'),
    r.created_at, r.closed_at
  from public.rental_bookings r where r.owner_id = p_user_id
  union all
  select 'space', s.id, s.guest_id, s.status = 'completed',
    s.status in ('completed', 'cancelled', 'resolved') and exists (select 1 from public.space_events e
      where e.space_booking_id = s.id and e.to_status = 'confirmed'),
    s.status = 'cancelled' and exists (select 1 from public.space_events e
      where e.space_booking_id = s.id and e.to_status = 'cancelled' and e.actor = 'provider'),
    s.created_at, s.closed_at
  from public.space_bookings s where s.owner_id = p_user_id;
$$;
revoke all on function app_private.provider_jobs(uuid) from public, anon, authenticated;

create or replace function app_private.compute_integrity_score(p_user_id uuid) returns smallint
language plpgsql security definer set search_path = '' as $$
declare
  v_pro public.professional_profiles%rowtype; v_has_pro boolean; v_profile public.profiles%rowtype; v_cfg jsonb;
  v_prior_mean numeric; v_prior_weight numeric; v_threshold integer; v_version smallint;
  v_first_n integer; v_first_w numeric;
  v_completed integer; v_accepted integer; v_completed_180 integer; v_pro_cancelled integer;
  v_review_n integer; v_review_sum numeric; v_rating_avg numeric; v_weight_n numeric; v_weight_sum numeric;
  v_arrivals integer; v_punctual integer; v_invites integer; v_responded integer; v_median numeric;
  v_customers integer; v_repeat integer; v_ledger integer; v_recent_negative boolean; v_listings boolean;
  f_verification numeric; f_completion numeric; f_reviews numeric; f_punctuality numeric;
  f_response numeric; f_disputes numeric; f_repeat numeric; f_profile numeric; f_history numeric;
  v_score smallint; v_new boolean;
begin
  select * into v_pro from public.professional_profiles where owner_id = p_user_id and deleted_at is null;
  v_has_pro := found;
  v_listings := exists (select 1 from public.stores where owner_id = p_user_id and deleted_at is null)
    or exists (select 1 from public.used_items where seller_id = p_user_id and deleted_at is null)
    or exists (select 1 from public.rental_items where owner_id = p_user_id and deleted_at is null)
    or exists (select 1 from public.spaces where owner_id = p_user_id and deleted_at is null);
  if not v_has_pro and not v_listings then return null; end if;
  select * into v_profile from public.profiles where id = p_user_id;
  select value into v_cfg from public.app_config where key = 'integrity_score_v1';
  v_prior_mean := coalesce((v_cfg ->> 'review_prior_mean')::numeric, 3.5);
  v_prior_weight := coalesce((v_cfg ->> 'review_prior_weight')::numeric, 5);
  v_threshold := coalesce((v_cfg ->> 'new_provider_threshold')::integer, 3);
  v_version := coalesce((v_cfg ->> 'score_version')::smallint, 1);
  v_first_n := coalesce((v_cfg ->> 'first_jobs_count')::integer, 3);
  v_first_w := coalesce((v_cfg ->> 'first_jobs_weight')::numeric, 2);

  f_verification :=
    case when v_profile.phone_verified_at is not null then 3 else 0 end +
    case when exists (select 1 from public.verification_cases c where c.user_id = p_user_id
      and c.level = 'identity' and c.status = 'approved') then 8 else 0 end +
    case when exists (select 1 from public.verification_cases c where c.user_id = p_user_id
      and c.level = 'business' and c.status = 'approved') then 2 else 0 end +
    case when exists (select 1 from public.verification_cases c where c.user_id = p_user_id
      and c.level = 'category' and c.status = 'approved') then 1 else 0 end +
    case when exists (select 1 from public.verification_cases c where c.user_id = p_user_id
      and c.level = 'field' and c.status = 'approved') then 1 else 0 end;

  select count(*) filter (where completed) into v_completed from app_private.provider_jobs(p_user_id);
  select count(*) filter (where accepted), count(*) filter (where accepted and completed),
    count(*) filter (where accepted and provider_cancelled)
  into v_accepted, v_completed_180, v_pro_cancelled
  from app_private.provider_jobs(p_user_id) where created_at >= now() - interval '180 days';
  f_completion := case when v_accepted = 0 then 10 else 20.0 * v_completed_180 / v_accepted end;

  -- Reviews on the first completed jobs carry extra weight (PRD 15.7).
  with first_jobs as (select id from app_private.provider_jobs(p_user_id) where completed and closed_at is not null
      order by closed_at, id limit v_first_n),
    weighted as (select r.rating_overall::numeric as rating,
      case when r.transaction_id in (select id from first_jobs) then v_first_w else 1 end as w
      from public.reviews r where r.subject_user_id = p_user_id and r.direction = 'customer_to_provider'
        and r.status = 'published' and r.deleted_at is null)
  select count(*), coalesce(sum(rating), 0), coalesce(sum(w), 0), coalesce(sum(w * rating), 0)
  into v_review_n, v_review_sum, v_weight_n, v_weight_sum from weighted;
  v_rating_avg := case when v_review_n = 0 then 0 else v_review_sum / v_review_n end;
  f_reviews := 20.0 * (((v_prior_weight * v_prior_mean + v_weight_sum) / (v_prior_weight + v_weight_n)) - 1) / 4;

  v_arrivals := 0; v_invites := 0;
  if v_has_pro then
    select count(*), count(*) filter (where a.arrived_at <= upper(b.scheduled_window))
    into v_arrivals, v_punctual
    from public.bookings b
    join lateral (select min(e.created_at) as arrived_at from public.booking_events e
      where e.booking_id = b.id and e.to_status = 'arrived') a on a.arrived_at is not null
    where b.professional_id = v_pro.id and b.status in ('customer_confirmed', 'reviewed');
    select count(*), count(*) filter (where i.status in ('quoted', 'declined'))
    into v_invites, v_responded
    from public.request_invitations i where i.professional_id = v_pro.id
      and i.notified_at is not null and i.created_at >= now() - interval '180 days';
    select percentile_cont(0.5) within group (order by extract(epoch from q.created_at - i.notified_at) / 60)
    into v_median
    from public.request_invitations i join public.quotations q
      on q.request_id = i.request_id and q.professional_id = i.professional_id
    where i.professional_id = v_pro.id and i.notified_at is not null and q.created_at >= i.notified_at
      and i.created_at >= now() - interval '180 days';
  end if;
  f_punctuality := case when v_arrivals = 0 then 5 else 10.0 * v_punctual / v_arrivals end;
  f_response := case when v_invites = 0 then 5 else
    5.0 * v_responded / v_invites +
    case when v_median is null then 0 when v_median <= 60 then 5 when v_median <= 240 then 2.5
      when v_median <= 1440 then 1.25 else 0 end end;

  select coalesce(sum(e.points), 0) into v_ledger from public.integrity_events e
  where e.subject_user_id = p_user_id and e.event_type in ('confirmed_complaint', 'no_show',
    'provider_cancellation', 'fake_listing_confirmed', 'fake_review_confirmed', 'appeal_successful',
    'late_rental_return', 'warning', 'score_adjustment');
  f_disputes := greatest(0, least(10, 10 + v_ledger));

  select count(*), count(*) filter (where n >= 2) into v_customers, v_repeat
  from (select customer_id, count(*) as n from app_private.provider_jobs(p_user_id) where completed group by customer_id) c;
  f_repeat := case when v_customers = 0 then 0 else 5.0 * v_repeat / v_customers end;

  if v_has_pro then
    f_profile :=
      case when v_profile.avatar_path is not null then 1 else 0 end +
      case when length(v_pro.bio) >= 50 then 1 else 0 end +
      case when exists (select 1 from public.professional_services s where s.professional_id = v_pro.id
        and s.is_active and s.deleted_at is null) then 1 else 0 end +
      case when exists (select 1 from public.portfolio_items p where p.professional_id = v_pro.id
        and p.deleted_at is null) then 1 else 0 end +
      case when exists (select 1 from public.availability_rules a where a.professional_id = v_pro.id
        and a.deleted_at is null) then 1 else 0 end;
  else
    f_profile :=
      case when v_profile.avatar_path is not null then 2 else 0 end +
      case when exists (select 1 from public.stores where owner_id = p_user_id and status = 'active')
        or exists (select 1 from public.used_items where seller_id = p_user_id and status = 'active')
        or exists (select 1 from public.rental_items where owner_id = p_user_id and status = 'active')
        or exists (select 1 from public.spaces where owner_id = p_user_id and status = 'active') then 3 else 0 end;
  end if;

  select exists (select 1 from public.integrity_events e where e.subject_user_id = p_user_id
    and e.points < 0 and e.created_at >= now() - interval '365 days') into v_recent_negative;
  f_history := 3.0 * least(1, extract(epoch from now() - v_profile.created_at) / 31536000.0) +
    case when v_recent_negative then 0 else 2 end;

  v_new := v_completed < v_threshold;
  v_score := case when v_new then null else greatest(0, least(100, round(
    f_verification + f_completion + f_reviews + f_punctuality + f_response + f_disputes +
    f_repeat + f_profile + f_history)))::smallint end;

  insert into public.integrity_scores(subject_user_id, score, is_new_provider, completed_transactions,
    components, score_version, calculated_at)
  values (p_user_id, v_score, v_new, v_completed, jsonb_build_object(
      'verification', round(f_verification, 2), 'completion', round(f_completion, 2),
      'review_quality', round(f_reviews, 2), 'punctuality', round(f_punctuality, 2),
      'response', round(f_response, 2), 'disputes', round(f_disputes, 2),
      'repeat_customers', round(f_repeat, 2), 'profile_quality', round(f_profile, 2),
      'account_history', round(f_history, 2)), v_version, now())
  on conflict (subject_user_id) do update set score = excluded.score,
    is_new_provider = excluded.is_new_provider, completed_transactions = excluded.completed_transactions,
    components = excluded.components, score_version = excluded.score_version,
    calculated_at = excluded.calculated_at;

  if v_has_pro then
    update public.professional_profiles set
      rating_avg = round(v_rating_avg, 2), rating_count = v_review_n, completed_jobs = v_completed,
      response_rate = case when v_invites = 0 then 0 else round(100.0 * v_responded / v_invites, 2) end,
      median_response_minutes = round(v_median)::integer,
      repeat_customer_rate = case when v_customers = 0 then 0 else round(100.0 * v_repeat / v_customers, 2) end,
      cancellation_rate = case when v_accepted = 0 then 0 else round(100.0 * v_pro_cancelled / v_accepted, 2) end,
      integrity_score = coalesce(v_score, 50)
    where id = v_pro.id;
  end if;
  return v_score;
end;
$$;

create or replace function public.recompute_all_integrity_scores() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_count integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  for v_owner in select owner_id from public.professional_profiles where deleted_at is null
    union select owner_id from public.stores where deleted_at is null
    union select seller_id from public.used_items where deleted_at is null
    union select owner_id from public.rental_items where deleted_at is null
    union select owner_id from public.spaces where deleted_at is null loop
    perform app_private.compute_integrity_score(v_owner);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

create or replace function app_private.integrity_after_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'integrity_events' then
    perform app_private.compute_integrity_score(new.subject_user_id);
  elsif tg_table_name = 'reviews' then
    if new.direction = 'customer_to_provider' then
      perform app_private.compute_integrity_score(new.subject_user_id);
    end if;
  elsif tg_table_name = 'bookings' then
    perform app_private.compute_integrity_score(
      (select p.owner_id from public.professional_profiles p where p.id = new.professional_id));
  elsif tg_table_name = 'orders' then
    perform app_private.compute_integrity_score(new.seller_id);
  elsif tg_table_name in ('rental_bookings', 'space_bookings') then
    perform app_private.compute_integrity_score(new.owner_id);
  elsif tg_table_name = 'verification_cases' then
    perform app_private.compute_integrity_score(new.user_id);
  end if;
  return null;
end;
$$;
create trigger orders_recompute after update of status on public.orders
for each row when (old.status is distinct from new.status and new.status in
  ('confirmed', 'customer_confirmed', 'cancelled', 'resolved'))
execute function app_private.integrity_after_event();
create trigger rental_bookings_recompute after update of status on public.rental_bookings
for each row when (old.status is distinct from new.status and new.status in ('paid', 'completed', 'cancelled', 'resolved'))
execute function app_private.integrity_after_event();
create trigger space_bookings_recompute after update of status on public.space_bookings
for each row when (old.status is distinct from new.status and new.status in ('confirmed', 'completed', 'cancelled', 'resolved'))
execute function app_private.integrity_after_event();
