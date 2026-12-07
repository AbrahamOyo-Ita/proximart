-- B5: Resolution Centre. Disputes, append-only evidence and statements, written
-- decisions, one appeal to a different officer, and refund *requests*. Decisions never
-- edit money: refunds are queued for Finance, and score changes are integrity events.

create type public.transaction_kind as enum ('booking', 'order', 'rental', 'space_booking', 'bill_purchase');
create type public.dispute_issue as enum (
  'provider_no_show', 'customer_no_show', 'incomplete_work', 'poor_service', 'incorrect_price',
  'product_not_delivered', 'product_not_as_described', 'undisclosed_fault', 'rental_damage',
  'late_rental_return', 'deposit_disagreement', 'space_not_as_described',
  'space_owner_cancelled', 'pay_not_delivered', 'harassment', 'fraud', 'fake_review',
  'payment_dispute');
create type public.dispute_desired_outcome as enum
  ('correction', 'partial_refund', 'full_refund', 'replacement', 'other');
create type public.dispute_status as enum
  ('awaiting_response', 'under_review', 'decided', 'appealed', 'closed');
create type public.dispute_actor as enum ('claimant', 'respondent', 'resolution', 'system');
create type public.dispute_outcome as enum (
  'no_action', 'warning', 'service_correction', 'partial_refund', 'full_refund', 'replacement',
  'review_removal', 'score_adjustment', 'account_restriction', 'temporary_suspension',
  'permanent_suspension_recommended');
create type public.appeal_status as enum ('pending', 'upheld', 'overturned');
create type public.evidence_kind as enum ('photo', 'video', 'document');
create type public.refund_request_status as enum ('pending', 'approved', 'rejected', 'withdrawn');

create sequence public.dispute_reference_seq;
revoke all on sequence public.dispute_reference_seq from public, anon, authenticated;

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^RC-[0-9]{4}-[0-9]{6,}$'),
  transaction_kind public.transaction_kind not null,
  -- One typed FK per transaction kind. Orders, rentals, spaces and bills add theirs
  -- (and relax the check below) when those tables land.
  booking_id uuid unique references public.bookings(id) on delete restrict,
  claimant_id uuid not null references public.profiles(id) on delete restrict,
  respondent_id uuid not null references public.profiles(id) on delete restrict,
  issue public.dispute_issue not null,
  desired_outcome public.dispute_desired_outcome not null,
  description text not null check (length(trim(description)) between 30 and 2000),
  status public.dispute_status not null default 'awaiting_response',
  assigned_to uuid references public.profiles(id) on delete restrict,
  response_due_at timestamptz not null,
  decision_due_at timestamptz not null,
  decided_at timestamptz,
  closed_at timestamptz,
  open_idempotency_key text not null check (length(open_idempotency_key) between 8 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (claimant_id, open_idempotency_key),
  constraint disputes_distinct_parties check (claimant_id <> respondent_id),
  constraint disputes_typed_link check (transaction_kind = 'booking' and num_nonnulls(booking_id) = 1),
  constraint disputes_officer_not_party check (assigned_to is null or
    assigned_to not in (claimant_id, respondent_id)),
  constraint disputes_closed_at check ((status = 'closed') = (closed_at is not null))
);
create index disputes_claimant on public.disputes(claimant_id, created_at desc);
create index disputes_respondent on public.disputes(respondent_id, status);
create index disputes_queue on public.disputes(status, decision_due_at) where status <> 'closed';
create index disputes_assigned on public.disputes(assigned_to, status);
create trigger disputes_updated_at before update on public.disputes
for each row execute function public.set_updated_at();

alter table public.bookings
  add column settlement_hold boolean not null default false,
  add column settlement_hold_dispute_id uuid references public.disputes(id) on delete restrict,
  add constraint bookings_settlement_hold_link check (settlement_hold = (settlement_hold_dispute_id is not null));
create index bookings_settlement_hold on public.bookings(settlement_hold_dispute_id);

create function app_private.is_dispute_party(p_dispute_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.disputes d where d.id = p_dispute_id
    and (select auth.uid()) in (d.claimant_id, d.respondent_id));
$$;
-- Replaces the B3 helper, which read service_disputes. Admin and Super Admin, or the
-- Resolution Officer assigned to a case that is not closed.
create or replace function app_private.can_access_case(p_case_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin') or
    exists (select 1 from public.disputes d where d.id = p_case_id
      and d.assigned_to = (select auth.uid()) and d.status <> 'closed'
      and app_private.has_staff_role('resolution'));
$$;
revoke all on function app_private.is_dispute_party(uuid) from public, anon;
grant execute on function app_private.is_dispute_party(uuid) to authenticated;

alter table public.disputes enable row level security;
create policy disputes_party_read on public.disputes for select to authenticated
using ((select auth.uid()) in (claimant_id, respondent_id));
create policy disputes_staff_read on public.disputes for select to authenticated
using (app_private.can_access_case(id));
revoke all on public.disputes from anon, authenticated;
grant select on public.disputes to authenticated;

create table public.dispute_transitions (
  id uuid primary key default gen_random_uuid(),
  from_status public.dispute_status not null,
  to_status public.dispute_status not null,
  actor public.dispute_actor not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (from_status, to_status, actor)
);
create trigger dispute_transitions_updated_at before update on public.dispute_transitions
for each row execute function public.set_updated_at();
alter table public.dispute_transitions enable row level security;
revoke all on public.dispute_transitions from anon, authenticated;
insert into public.dispute_transitions(from_status, to_status, actor) values
  ('awaiting_response', 'under_review', 'respondent'),
  ('awaiting_response', 'under_review', 'system'),
  ('under_review', 'decided', 'resolution'),
  ('decided', 'appealed', 'claimant'),
  ('decided', 'appealed', 'respondent'),
  ('decided', 'closed', 'system'),
  ('appealed', 'closed', 'resolution');

create table public.dispute_events (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes(id) on delete restrict,
  from_status public.dispute_status,
  to_status public.dispute_status not null,
  actor_id uuid references public.profiles(id) on delete restrict,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dispute_events_dispute_time on public.dispute_events(dispute_id, created_at, id);
create index dispute_events_actor on public.dispute_events(actor_id);
create trigger dispute_events_updated_at before update on public.dispute_events
for each row execute function public.set_updated_at();
create trigger dispute_events_append_only before update or delete on public.dispute_events
for each row execute function app_private.reject_append_only_change();

create table public.dispute_evidence (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes(id) on delete restrict,
  uploader_id uuid not null references public.profiles(id) on delete restrict,
  kind public.evidence_kind not null,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  note text check (note is null or length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dispute_evidence_limits check (
    (kind = 'photo' and mime_type in ('image/jpeg', 'image/png', 'image/webp') and size_bytes <= 8388608) or
    (kind = 'video' and mime_type in ('video/mp4', 'video/webm', 'video/quicktime') and size_bytes <= 31457280) or
    (kind = 'document' and mime_type = 'application/pdf' and size_bytes <= 10485760))
);
create index dispute_evidence_dispute on public.dispute_evidence(dispute_id, created_at);
create index dispute_evidence_uploader on public.dispute_evidence(uploader_id);
create trigger dispute_evidence_updated_at before update on public.dispute_evidence
for each row execute function public.set_updated_at();
create trigger dispute_evidence_append_only before update or delete on public.dispute_evidence
for each row execute function app_private.reject_append_only_change();

create table public.dispute_responses (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes(id) on delete restrict,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (length(trim(body)) between 30 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dispute_responses_dispute on public.dispute_responses(dispute_id, created_at, id);
create index dispute_responses_author on public.dispute_responses(author_id);
create trigger dispute_responses_updated_at before update on public.dispute_responses
for each row execute function public.set_updated_at();
create trigger dispute_responses_append_only before update or delete on public.dispute_responses
for each row execute function app_private.reject_append_only_change();

create table public.dispute_decisions (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes(id) on delete restrict,
  officer_id uuid not null references public.profiles(id) on delete restrict,
  outcome public.dispute_outcome not null,
  refund_amount_kobo bigint not null default 0 check (refund_amount_kobo >= 0),
  integrity_points smallint not null default 0 check (integrity_points between -20 and 0),
  reason text not null check (length(trim(reason)) between 30 and 4000),
  is_appeal_decision boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index dispute_decisions_one_original on public.dispute_decisions(dispute_id)
  where not is_appeal_decision;
create unique index dispute_decisions_one_appeal on public.dispute_decisions(dispute_id)
  where is_appeal_decision;
create index dispute_decisions_officer on public.dispute_decisions(officer_id);
create trigger dispute_decisions_updated_at before update on public.dispute_decisions
for each row execute function public.set_updated_at();
create trigger dispute_decisions_append_only before update or delete on public.dispute_decisions
for each row execute function app_private.reject_append_only_change();

create table public.appeals (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null unique references public.disputes(id) on delete restrict,
  appellant_id uuid not null references public.profiles(id) on delete restrict,
  original_officer_id uuid not null references public.profiles(id) on delete restrict,
  reviewer_id uuid references public.profiles(id) on delete restrict,
  body text not null check (length(trim(body)) between 30 and 2000),
  status public.appeal_status not null default 'pending',
  decision_reason text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appeals_different_officer check (reviewer_id is null or reviewer_id <> original_officer_id),
  constraint appeals_decision_fields check ((status = 'pending') = (decided_at is null))
);
create index appeals_queue on public.appeals(status, created_at);
create index appeals_reviewer on public.appeals(reviewer_id);
create index appeals_appellant on public.appeals(appellant_id);
create index appeals_original_officer on public.appeals(original_officer_id);
create trigger appeals_updated_at before update on public.appeals
for each row execute function public.set_updated_at();

-- Not a refund. A Finance Officer approves or rejects each request in the payments
-- stage; the payment worker then calls Paystack and records the provider reference.
create table public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes(id) on delete restrict,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  amount_kobo bigint not null check (amount_kobo > 0),
  status public.refund_request_status not null default 'pending',
  requested_by uuid not null references public.profiles(id) on delete restrict,
  reason text not null check (length(trim(reason)) >= 10),
  decided_by uuid references public.profiles(id) on delete restrict,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index refund_requests_queue on public.refund_requests(status, created_at);
create index refund_requests_dispute on public.refund_requests(dispute_id);
create index refund_requests_booking on public.refund_requests(booking_id);
create index refund_requests_requested_by on public.refund_requests(requested_by);
create index refund_requests_decided_by on public.refund_requests(decided_by);
create trigger refund_requests_updated_at before update on public.refund_requests
for each row execute function public.set_updated_at();

alter table public.dispute_events enable row level security;
alter table public.dispute_evidence enable row level security;
alter table public.dispute_responses enable row level security;
alter table public.dispute_decisions enable row level security;
alter table public.appeals enable row level security;
alter table public.refund_requests enable row level security;
create policy dispute_events_read on public.dispute_events for select to authenticated
using (app_private.is_dispute_party(dispute_id) or app_private.can_access_case(dispute_id));
create policy dispute_evidence_read on public.dispute_evidence for select to authenticated
using (app_private.is_dispute_party(dispute_id) or app_private.can_access_case(dispute_id));
create policy dispute_responses_read on public.dispute_responses for select to authenticated
using (app_private.is_dispute_party(dispute_id) or app_private.can_access_case(dispute_id));
create policy dispute_decisions_read on public.dispute_decisions for select to authenticated
using (app_private.is_dispute_party(dispute_id) or app_private.can_access_case(dispute_id));
create policy appeals_read on public.appeals for select to authenticated
using (app_private.is_dispute_party(dispute_id) or app_private.can_access_case(dispute_id)
  or reviewer_id = (select auth.uid()));
create policy refund_requests_read on public.refund_requests for select to authenticated
using (app_private.is_dispute_party(dispute_id) or app_private.can_access_case(dispute_id)
  or app_private.has_staff_role('finance'));
revoke all on public.dispute_events, public.dispute_evidence, public.dispute_responses,
  public.dispute_decisions, public.appeals, public.refund_requests from anon, authenticated;
grant select on public.dispute_events, public.dispute_evidence, public.dispute_responses,
  public.dispute_decisions, public.appeals, public.refund_requests to authenticated;

-- Internal: validate one status move against dispute_transitions and log it.
-- The caller has already locked the dispute row.
create function app_private.set_dispute_status(p_dispute_id uuid, p_from public.dispute_status,
  p_to public.dispute_status, p_actor public.dispute_actor, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.dispute_transitions where from_status = p_from
    and to_status = p_to and actor = p_actor) then
    raise exception 'invalid dispute transition' using errcode = '22023'; end if;
  update public.disputes set status = p_to,
    decided_at = case when p_to = 'decided' then now() else decided_at end,
    closed_at = case when p_to = 'closed' then now() else closed_at end
  where id = p_dispute_id;
  insert into public.dispute_events(dispute_id, from_status, to_status, actor_id, reason)
  values (p_dispute_id, p_from, p_to, auth.uid(), p_reason);
end;
$$;
revoke all on function app_private.set_dispute_status(uuid, public.dispute_status,
  public.dispute_status, public.dispute_actor, text) from public, anon, authenticated;

-- Internal: attach uploaded evidence files. p_evidence is
-- [{"kind":"photo","storage_path":"{uid}/{uuid}.jpg","mime_type":"image/jpeg","size_bytes":1,"note":"..."}]
create function app_private.add_dispute_evidence_rows(p_dispute_id uuid, p_uploader uuid,
  p_evidence jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_item jsonb; v_count integer := 0;
begin
  if p_evidence is null or jsonb_typeof(p_evidence) <> 'array' then
    raise exception 'evidence must be an array' using errcode = '22023'; end if;
  if jsonb_array_length(p_evidence) > 10 or
    (select count(*) from public.dispute_evidence where dispute_id = p_dispute_id
      and uploader_id = p_uploader) + jsonb_array_length(p_evidence) > 20 then
    raise exception 'evidence limit reached' using errcode = '54000'; end if;
  for v_item in select * from jsonb_array_elements(p_evidence) loop
    perform app_private.assert_owned_object('dispute-evidence', v_item ->> 'storage_path', p_uploader);
    insert into public.dispute_evidence(dispute_id, uploader_id, kind, storage_path, mime_type,
      size_bytes, note)
    values (p_dispute_id, p_uploader, (v_item ->> 'kind')::public.evidence_kind,
      v_item ->> 'storage_path', v_item ->> 'mime_type', (v_item ->> 'size_bytes')::bigint,
      nullif(trim(coalesce(v_item ->> 'note', '')), ''));
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function app_private.add_dispute_evidence_rows(uuid, uuid, jsonb) from public, anon, authenticated;

-- "Report a problem". Opens a case, moves the booking to disputed and pauses
-- settlement on it, all in one transaction.
create function public.open_dispute(p_transaction_kind public.transaction_kind,
  p_transaction_id uuid, p_issue public.dispute_issue,
  p_desired_outcome public.dispute_desired_outcome, p_description text,
  p_idempotency_key text, p_evidence jsonb default '[]'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_booking public.bookings%rowtype; v_owner uuid;
  v_actor public.service_actor; v_respondent uuid; v_id uuid; v_ref text;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if length(coalesce(p_idempotency_key, '')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode = '22023'; end if;
  select id into v_id from public.disputes where claimant_id = v_uid
    and open_idempotency_key = p_idempotency_key;
  if v_id is not null then return v_id; end if;
  if p_transaction_kind <> 'booking' then
    raise exception 'disputes for % are not available yet', p_transaction_kind using errcode = '0A000'; end if;
  if length(trim(coalesce(p_description, ''))) not between 30 and 2000 then
    raise exception 'description must be 30 to 2000 characters' using errcode = '22023'; end if;
  select * into v_booking from public.bookings where id = p_transaction_id
    and deleted_at is null for update;
  if not found then raise exception 'booking not found' using errcode = 'P0002'; end if;
  select owner_id into v_owner from public.professional_profiles where id = v_booking.professional_id;
  if v_uid = v_booking.customer_id then v_actor := 'customer'; v_respondent := v_owner;
  elsif v_uid = v_owner then v_actor := 'professional'; v_respondent := v_booking.customer_id;
  else raise exception 'booking party required' using errcode = '42501'; end if;
  if exists (select 1 from public.disputes where booking_id = v_booking.id) then
    raise exception 'this booking already has a case' using errcode = '23505'; end if;

  v_ref := 'RC-' || to_char(now() at time zone 'Africa/Lagos', 'YYYY') || '-' ||
    lpad(nextval('public.dispute_reference_seq')::text, 6, '0');
  insert into public.disputes(reference, transaction_kind, booking_id, claimant_id, respondent_id,
    issue, desired_outcome, description, response_due_at, decision_due_at, open_idempotency_key)
  values (v_ref, 'booking', v_booking.id, v_uid, v_respondent, p_issue, p_desired_outcome,
    trim(p_description), now() + interval '48 hours', now() + interval '48 hours' + interval '7 days',
    p_idempotency_key)
  returning id into v_id;
  insert into public.dispute_events(dispute_id, from_status, to_status, actor_id, reason)
  values (v_id, null, 'awaiting_response', v_uid, 'Case opened');
  -- Validates the booking edge (and its linked request edge) for this actor.
  perform app_private.apply_booking_transition(v_booking.id, 'disputed', v_actor,
    'Case ' || v_ref || ' opened', jsonb_build_object('dispute_id', v_id));
  update public.bookings set settlement_hold = true, settlement_hold_dispute_id = v_id
  where id = v_booking.id;
  perform app_private.add_dispute_evidence_rows(v_id, v_uid, coalesce(p_evidence, '[]'::jsonb));
  perform app_private.enqueue_service_notice(v_respondent, 'dispute.opened', v_id);
  return v_id;
end;
$$;
revoke all on function public.open_dispute(public.transaction_kind, uuid, public.dispute_issue,
  public.dispute_desired_outcome, text, text, jsonb) from public, anon;
grant execute on function public.open_dispute(public.transaction_kind, uuid, public.dispute_issue,
  public.dispute_desired_outcome, text, text, jsonb) to authenticated;

-- Either party adds a statement. The respondent's first statement moves the case to review.
create function public.respond_dispute(p_dispute_id uuid, p_body text,
  p_evidence jsonb default '[]'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_row public.disputes%rowtype; v_id uuid;
begin
  select * into v_row from public.disputes where id = p_dispute_id for update;
  if not found then raise exception 'case not found' using errcode = 'P0002'; end if;
  if v_uid is null or v_uid not in (v_row.claimant_id, v_row.respondent_id) then
    raise exception 'case party required' using errcode = '42501'; end if;
  if v_row.status not in ('awaiting_response', 'under_review') then
    raise exception 'case is no longer taking statements' using errcode = '22023'; end if;
  insert into public.dispute_responses(dispute_id, author_id, body)
  values (p_dispute_id, v_uid, trim(p_body)) returning id into v_id;
  perform app_private.add_dispute_evidence_rows(p_dispute_id, v_uid, coalesce(p_evidence, '[]'::jsonb));
  if v_uid = v_row.respondent_id and v_row.status = 'awaiting_response' then
    perform app_private.set_dispute_status(p_dispute_id, 'awaiting_response', 'under_review',
      'respondent', 'Respondent replied');
  end if;
  perform app_private.enqueue_service_notice(
    case when v_uid = v_row.claimant_id then v_row.respondent_id else v_row.claimant_id end,
    'dispute.response', p_dispute_id);
  if v_row.assigned_to is not null then
    perform app_private.enqueue_service_notice(v_row.assigned_to, 'dispute.response', p_dispute_id);
  end if;
  return v_id;
end;
$$;
revoke all on function public.respond_dispute(uuid, text, jsonb) from public, anon;
grant execute on function public.respond_dispute(uuid, text, jsonb) to authenticated;

-- Evidence without a statement, while the case is open or under appeal.
create function public.add_dispute_evidence(p_dispute_id uuid, p_evidence jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_row public.disputes%rowtype;
begin
  select * into v_row from public.disputes where id = p_dispute_id for update;
  if not found then raise exception 'case not found' using errcode = 'P0002'; end if;
  if auth.uid() is null or auth.uid() not in (v_row.claimant_id, v_row.respondent_id) then
    raise exception 'case party required' using errcode = '42501'; end if;
  if v_row.status not in ('awaiting_response', 'under_review', 'appealed') then
    raise exception 'case is not accepting evidence' using errcode = '22023'; end if;
  return app_private.add_dispute_evidence_rows(p_dispute_id, auth.uid(), p_evidence);
end;
$$;
revoke all on function public.add_dispute_evidence(uuid, jsonb) from public, anon;
grant execute on function public.add_dispute_evidence(uuid, jsonb) to authenticated;

create function public.assign_dispute(p_dispute_id uuid, p_officer uuid, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_before jsonb; v_after jsonb; v_row public.disputes%rowtype; v_original uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' and not (app_private.has_staff_role('admin')
    or app_private.has_staff_role('super_admin')) then
    raise exception 'admin or service role required' using errcode = '42501'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'audit reason required' using errcode = '22023'; end if;
  if not exists (select 1 from public.staff_roles where user_id = p_officer
    and role = 'resolution' and revoked_at is null) then
    raise exception 'active resolution officer required' using errcode = '22023'; end if;
  select * into v_row from public.disputes where id = p_dispute_id for update;
  if not found or v_row.status = 'closed' then
    raise exception 'open case not found' using errcode = 'P0002'; end if;
  if p_officer in (v_row.claimant_id, v_row.respondent_id) then
    raise exception 'officer cannot be a party' using errcode = '42501'; end if;
  if v_row.status = 'appealed' then
    select original_officer_id into v_original from public.appeals where dispute_id = p_dispute_id;
    if p_officer = v_original then
      raise exception 'appeal needs a different officer' using errcode = '42501'; end if;
    update public.appeals set reviewer_id = p_officer where dispute_id = p_dispute_id;
  elsif v_row.status = 'decided' then
    raise exception 'decided case cannot be reassigned' using errcode = '22023';
  end if;
  v_before := to_jsonb(v_row);
  update public.disputes set assigned_to = p_officer where id = p_dispute_id;
  select to_jsonb(d) into v_after from public.disputes d where d.id = p_dispute_id;
  perform public.log_audit('dispute.assign', 'disputes', p_dispute_id, v_before, v_after, p_reason);
  perform app_private.enqueue_service_notice(p_officer, 'dispute.assigned', p_dispute_id);
  return p_dispute_id;
end;
$$;
revoke all on function public.assign_dispute(uuid, uuid, text) from public, anon;
grant execute on function public.assign_dispute(uuid, uuid, text) to authenticated, service_role;

-- Written decision by the assigned Resolution Officer. Outcomes are applied as rows:
-- a refund request for Finance, an integrity event for the respondent, and the
-- booking's resolved state. Settlement stays paused until the appeal window closes.
create function public.decide_dispute(p_dispute_id uuid, p_outcome public.dispute_outcome,
  p_refund_amount_kobo bigint, p_integrity_points smallint, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_row public.disputes%rowtype; v_booking public.bookings%rowtype;
  v_decision uuid; v_committed bigint; v_points smallint := coalesce(p_integrity_points, 0);
  v_refund bigint := coalesce(p_refund_amount_kobo, 0);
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
  select * into v_booking from public.bookings where id = v_row.booking_id for update;
  if p_outcome in ('partial_refund', 'full_refund') then
    if v_row.claimant_id <> v_booking.customer_id then
      raise exception 'refunds go to the paying customer' using errcode = '22023'; end if;
    if v_booking.payment_state <> 'paid' then
      raise exception 'no verified payment to refund' using errcode = '22023'; end if;
    select coalesce(sum(amount_kobo), 0) into v_committed from public.refund_requests
    where booking_id = v_booking.id and status in ('pending', 'approved');
    if (p_outcome = 'full_refund' and v_refund <> v_booking.amount_kobo - v_committed) or
      (p_outcome = 'partial_refund' and (v_refund <= 0 or v_refund >= v_booking.amount_kobo - v_committed)) then
      raise exception 'refund amount does not match the outcome' using errcode = '22023'; end if;
  elsif v_refund <> 0 then
    raise exception 'only refund outcomes carry an amount' using errcode = '22023';
  end if;

  insert into public.dispute_decisions(dispute_id, officer_id, outcome, refund_amount_kobo,
    integrity_points, reason)
  values (p_dispute_id, v_uid, p_outcome, v_refund, v_points, p_reason) returning id into v_decision;
  if v_refund > 0 then
    insert into public.refund_requests(dispute_id, booking_id, amount_kobo, requested_by, reason)
    values (p_dispute_id, v_booking.id, v_refund, v_uid, 'Resolution decision ' || v_row.reference);
  end if;
  if v_points < 0 then
    perform app_private.record_integrity_event(v_row.respondent_id, 'confirmed_complaint', v_points,
      'Confirmed complaint in case ' || v_row.reference, 'dispute', p_dispute_id, v_uid);
  elsif p_outcome = 'warning' then
    perform app_private.record_integrity_event(v_row.respondent_id, 'warning', 0::smallint,
      'Warning issued in case ' || v_row.reference, 'dispute', p_dispute_id, v_uid);
  end if;
  perform app_private.set_dispute_status(p_dispute_id, 'under_review', 'decided', 'resolution', p_reason);
  perform app_private.apply_booking_transition(v_booking.id, 'resolved', 'resolution', p_reason,
    jsonb_build_object('dispute_id', p_dispute_id, 'decision_id', v_decision));
  perform public.log_audit('dispute.decide', 'disputes', p_dispute_id, to_jsonb(v_row),
    (select to_jsonb(d) from public.disputes d where d.id = p_dispute_id), p_reason);
  perform app_private.enqueue_service_notice(v_row.claimant_id, 'dispute.decided', p_dispute_id);
  perform app_private.enqueue_service_notice(v_row.respondent_id, 'dispute.decided', p_dispute_id);
  return v_decision;
end;
$$;
revoke all on function public.decide_dispute(uuid, public.dispute_outcome, bigint, smallint, text) from public, anon;
grant execute on function public.decide_dispute(uuid, public.dispute_outcome, bigint, smallint, text) to authenticated;

-- Once, by either party, within 7 days of the decision. Goes to a different officer:
-- the least-loaded active one, or unassigned for an admin to assign.
create function public.appeal_dispute(p_dispute_id uuid, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_row public.disputes%rowtype; v_actor public.dispute_actor;
  v_original uuid; v_reviewer uuid; v_id uuid;
begin
  select * into v_row from public.disputes where id = p_dispute_id for update;
  if not found then raise exception 'case not found' using errcode = 'P0002'; end if;
  if v_uid = v_row.claimant_id then v_actor := 'claimant';
  elsif v_uid = v_row.respondent_id then v_actor := 'respondent';
  else raise exception 'case party required' using errcode = '42501'; end if;
  if exists (select 1 from public.appeals where dispute_id = p_dispute_id) then
    raise exception 'this case has already been appealed' using errcode = '23505'; end if;
  if v_row.status <> 'decided' or v_row.decided_at < now() - interval '7 days' then
    raise exception 'appeal window has closed' using errcode = '22023'; end if;
  select officer_id into v_original from public.dispute_decisions
  where dispute_id = p_dispute_id and not is_appeal_decision;
  select r.user_id into v_reviewer from public.staff_roles r
  join public.profiles p on p.id = r.user_id and p.deleted_at is null
  where r.role = 'resolution' and r.revoked_at is null
    and r.user_id not in (v_original, v_row.claimant_id, v_row.respondent_id)
  order by (select count(*) from public.disputes d where d.assigned_to = r.user_id
    and d.status <> 'closed'), r.created_at
  limit 1;
  insert into public.appeals(dispute_id, appellant_id, original_officer_id, reviewer_id, body)
  values (p_dispute_id, v_uid, v_original, v_reviewer, trim(p_body)) returning id into v_id;
  update public.disputes set assigned_to = v_reviewer where id = p_dispute_id;
  perform app_private.set_dispute_status(p_dispute_id, 'decided', 'appealed', v_actor, 'Appeal lodged');
  if v_reviewer is not null then
    perform app_private.enqueue_service_notice(v_reviewer, 'dispute.appeal_assigned', p_dispute_id);
  end if;
  perform app_private.enqueue_service_notice(
    case when v_actor = 'claimant' then v_row.respondent_id else v_row.claimant_id end,
    'dispute.appealed', p_dispute_id);
  return v_id;
end;
$$;
revoke all on function public.appeal_dispute(uuid, text) from public, anon;
grant execute on function public.appeal_dispute(uuid, text) to authenticated;

-- The appeal officer upholds or overturns. Overturning reverses the original sanctions:
-- the score points come back through an appeal_successful event and pending refund
-- requests are withdrawn. A different outcome after an overturn needs a new case.
create function public.decide_appeal(p_appeal_id uuid, p_result public.appeal_status, p_reason text)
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
  update public.bookings set settlement_hold = false, settlement_hold_dispute_id = null
  where id = v_row.booking_id and settlement_hold_dispute_id = v_row.id;
  perform public.log_audit('dispute.appeal_decide', 'appeals', p_appeal_id, to_jsonb(v_appeal),
    (select to_jsonb(a) from public.appeals a where a.id = p_appeal_id), p_reason);
  perform app_private.enqueue_service_notice(v_row.claimant_id, 'dispute.appeal_decided', v_row.id);
  perform app_private.enqueue_service_notice(v_row.respondent_id, 'dispute.appeal_decided', v_row.id);
  return v_decision;
end;
$$;
revoke all on function public.decide_appeal(uuid, public.appeal_status, text) from public, anon;
grant execute on function public.decide_appeal(uuid, public.appeal_status, text) to authenticated;

-- Cron: silent respondents go to review after 48 hours, and decided cases with no
-- appeal close after 7 days, which lifts the settlement hold.
create function public.advance_disputes() returns integer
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
  for v_row in select id, booking_id from public.disputes where status = 'decided'
    and decided_at <= now() - interval '7 days' order by decided_at limit 200 for update skip locked loop
    perform app_private.set_dispute_status(v_row.id, 'decided', 'closed', 'system', 'Appeal window ended');
    update public.bookings set settlement_hold = false, settlement_hold_dispute_id = null
    where id = v_row.booking_id and settlement_hold_dispute_id = v_row.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.advance_disputes() from public, anon, authenticated;
grant execute on function public.advance_disputes() to service_role;
select cron.schedule('proximart-advance-disputes', '*/15 * * * *', 'select public.advance_disputes()');
