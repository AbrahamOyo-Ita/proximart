-- B4: payments, Paystack webhook intake, refunds, payout accounts and settlements (PRD 16).
--
-- * The server never trusts a client "paid" message. The `payments` Edge Function calls
--   create_payment_intent (service role) which prices the item from the database; the
--   `payment-webhook` Edge Function verifies the Paystack signature, stores the event with
--   record_webhook_event, re-verifies the transaction with Paystack and only then calls
--   apply_payment_result. Each step is idempotent.
-- * Refunds can never exceed the payment: payments.refunded_kobo has a CHECK, and a trigger
--   locks the payment and refuses any refund that would push committed refunds past it.
--   Full refunds under the auto limit from cancellation rules, and deposit returns, are
--   approved automatically; every other refund waits for a Finance Officer.
-- * Settlements are scheduled only for finished transactions with no hold and no
--   undecided refund, net of commission, and paid only to a verified payout account whose
--   24-hour change hold has passed, in batches of at least the minimum payout.
-- * Fees live in app_config.fees_v1, not in code.

insert into public.app_config(key, value, is_public) values
('fees_v1', '{"service_commission_bps":500,"service_commission_min_kobo":10000,
  "service_commission_cap_kobo":500000,"store_commission_bps":300,"used_commission_bps":300,
  "used_free_below_kobo":2000000,"rental_fee_bps":500,"space_fee_bps":500,
  "auto_refund_limit_kobo":2000000,"min_payout_kobo":100000}'::jsonb, false)
on conflict (key) do nothing;

create type public.payment_status as enum
  ('created', 'pending', 'successful', 'failed', 'abandoned', 'partially_refunded', 'refunded', 'reversed');
create type public.payment_purpose as enum ('full', 'deposit', 'balance');
create type public.refund_status as enum ('requested', 'approved', 'rejected', 'processing', 'succeeded', 'failed');
create type public.refund_source as enum
  ('customer_cancellation', 'provider_cancellation', 'failed_fulfilment', 'late_payment',
   'deposit_return', 'resolution_decision');
create type public.settlement_status as enum ('scheduled', 'processing', 'paid', 'failed', 'cancelled');
create type public.webhook_provider as enum ('paystack');

create sequence public.payment_reference_seq;
create sequence public.settlement_reference_seq;
revoke all on sequence public.payment_reference_seq, public.settlement_reference_seq from public, anon, authenticated;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^PM-[0-9]{4}-[0-9]{6,}$'),
  payer_id uuid not null references public.profiles(id) on delete restrict,
  transaction_kind public.transaction_kind not null,
  booking_id uuid references public.bookings(id) on delete restrict,
  order_id uuid references public.orders(id) on delete restrict,
  rental_booking_id uuid references public.rental_bookings(id) on delete restrict,
  space_booking_id uuid references public.space_bookings(id) on delete restrict,
  purpose public.payment_purpose not null default 'full',
  amount_kobo bigint not null check (amount_kobo > 0),
  refunded_kobo bigint not null default 0 check (refunded_kobo >= 0),
  currency char(3) not null default 'NGN' check (currency = 'NGN'),
  status public.payment_status not null default 'created',
  provider_reference text unique,
  channel text,
  card_signature text,
  card_last4 char(4),
  failure_reason text,
  paid_at timestamptz,
  idempotency_key text not null check (length(idempotency_key) between 8 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (payer_id, idempotency_key),
  constraint payments_refund_cap check (refunded_kobo <= amount_kobo),
  constraint payments_typed_link check (num_nonnulls(booking_id, order_id, rental_booking_id, space_booking_id) = 1
    and case transaction_kind when 'booking' then booking_id is not null when 'order' then order_id is not null
      when 'rental' then rental_booking_id is not null when 'space_booking' then space_booking_id is not null
      else false end),
  constraint payments_purpose check (purpose = 'full' or transaction_kind = 'booking')
);
-- One live payment per transaction and purpose.
create unique index payments_one_live on public.payments
  (coalesce(booking_id, order_id, rental_booking_id, space_booking_id), purpose)
  where status in ('created', 'pending', 'successful', 'partially_refunded', 'refunded');
create index payments_payer on public.payments(payer_id, created_at desc);
create index payments_booking on public.payments(booking_id) where booking_id is not null;
create index payments_order on public.payments(order_id) where order_id is not null;
create index payments_rental on public.payments(rental_booking_id) where rental_booking_id is not null;
create index payments_space on public.payments(space_booking_id) where space_booking_id is not null;
create index payments_status on public.payments(status, created_at);
create index payments_card_signature on public.payments(card_signature) where card_signature is not null;
create trigger payments_updated_at before update on public.payments
for each row execute function public.set_updated_at();

create table public.payment_transitions (
  id uuid primary key default gen_random_uuid(),
  from_status public.payment_status not null,
  to_status public.payment_status not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (from_status, to_status)
);
create trigger payment_transitions_updated_at before update on public.payment_transitions
for each row execute function public.set_updated_at();
insert into public.payment_transitions(from_status, to_status) values
('created', 'pending'), ('created', 'failed'), ('created', 'successful'), ('created', 'abandoned'),
('pending', 'successful'), ('pending', 'failed'), ('pending', 'abandoned'),
('successful', 'partially_refunded'), ('successful', 'refunded'), ('successful', 'reversed'),
('partially_refunded', 'partially_refunded'), ('partially_refunded', 'refunded'), ('partially_refunded', 'reversed');

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  from_status public.payment_status,
  to_status public.payment_status not null,
  amount_kobo bigint not null check (amount_kobo >= 0),
  provider_event_id text,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_events_payment on public.payment_events(payment_id, created_at, id);
create trigger payment_events_updated_at before update on public.payment_events
for each row execute function public.set_updated_at();
create trigger payment_events_append_only before update or delete on public.payment_events
for each row execute function app_private.reject_append_only_change();

-- Raw provider events. No client can read them.
create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider public.webhook_provider not null,
  provider_event_id text not null check (length(provider_event_id) between 1 and 200),
  event_type text not null,
  signature_valid boolean not null,
  payload_hash text not null,
  payload jsonb,
  processed_at timestamptz,
  failure_code text,
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);
create index webhook_events_unprocessed on public.webhook_events(created_at) where processed_at is null;
create trigger webhook_events_updated_at before update on public.webhook_events
for each row execute function public.set_updated_at();

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  refund_request_id uuid unique references public.refund_requests(id) on delete restrict,
  amount_kobo bigint not null check (amount_kobo > 0),
  source public.refund_source not null,
  status public.refund_status not null default 'requested',
  reason text not null check (length(trim(reason)) >= 10),
  requested_by uuid references public.profiles(id) on delete restrict,
  approved_by uuid references public.profiles(id) on delete restrict,
  decided_at timestamptz,
  provider_reference text unique,
  failure_reason text,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (payment_id, idempotency_key)
);
create index refunds_queue on public.refunds(status, created_at);
create index refunds_requested_by on public.refunds(requested_by);
create index refunds_approved_by on public.refunds(approved_by);
create trigger refunds_updated_at before update on public.refunds
for each row execute function public.set_updated_at();

-- The database constraint behind "never refunded beyond the original amount".
create function app_private.enforce_refund_cap() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_amount bigint; v_committed bigint;
begin
  if new.status not in ('requested', 'approved', 'processing', 'succeeded') then return new; end if;
  select amount_kobo into v_amount from public.payments where id = new.payment_id for update;
  select coalesce(sum(amount_kobo), 0) into v_committed from public.refunds
  where payment_id = new.payment_id and id <> new.id and status in ('requested', 'approved', 'processing', 'succeeded');
  if v_committed + new.amount_kobo > v_amount then
    raise exception 'refunds would exceed the payment' using errcode = '23514'; end if;
  return new;
end;
$$;
revoke all on function app_private.enforce_refund_cap() from public, anon, authenticated;
create trigger refunds_cap before insert or update of status, amount_kobo on public.refunds
for each row execute function app_private.enforce_refund_cap();

create table public.payout_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  bank_code text not null check (bank_code ~ '^[0-9A-Za-z]{2,10}$'),
  account_last4 char(4) not null check (account_last4 ~ '^[0-9]{4}$'),
  account_name text not null check (length(trim(account_name)) between 2 and 120),
  recipient_code text not null unique,
  verified_at timestamptz not null,
  hold_until timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index payout_accounts_one_active on public.payout_accounts(owner_id) where active;
create trigger payout_accounts_updated_at before update on public.payout_accounts
for each row execute function public.set_updated_at();

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^ST-[0-9]{4}-[0-9]{6,}$'),
  payee_id uuid not null references public.profiles(id) on delete restrict,
  transaction_kind public.transaction_kind not null,
  booking_id uuid unique references public.bookings(id) on delete restrict,
  order_id uuid unique references public.orders(id) on delete restrict,
  rental_booking_id uuid unique references public.rental_bookings(id) on delete restrict,
  space_booking_id uuid unique references public.space_bookings(id) on delete restrict,
  gross_kobo bigint not null check (gross_kobo > 0),
  commission_kobo bigint not null check (commission_kobo >= 0),
  amount_kobo bigint not null check (amount_kobo > 0),
  status public.settlement_status not null default 'scheduled',
  payout_account_id uuid references public.payout_accounts(id) on delete restrict,
  provider_reference text unique,
  attempts integer not null default 0 check (attempts >= 0),
  failure_reason text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint settlements_net check (amount_kobo = gross_kobo - commission_kobo),
  constraint settlements_typed_link check (num_nonnulls(booking_id, order_id, rental_booking_id, space_booking_id) = 1)
);
create index settlements_payee on public.settlements(payee_id, created_at desc);
create index settlements_due on public.settlements(status, payee_id);
create index settlements_payout_account on public.settlements(payout_account_id);
create trigger settlements_updated_at before update on public.settlements
for each row execute function public.set_updated_at();

alter table public.refund_requests
  add column payment_id uuid references public.payments(id) on delete restrict,
  alter column booking_id drop not null;
create index refund_requests_payment on public.refund_requests(payment_id);

alter table public.payments enable row level security;
alter table public.payment_transitions enable row level security;
alter table public.payment_events enable row level security;
alter table public.webhook_events enable row level security;
alter table public.refunds enable row level security;
alter table public.payout_accounts enable row level security;
alter table public.settlements enable row level security;

create function app_private.is_finance_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.has_staff_role('finance') or app_private.has_staff_role('admin')
    or app_private.has_staff_role('super_admin');
$$;
revoke all on function app_private.is_finance_staff() from public, anon;
grant execute on function app_private.is_finance_staff() to authenticated;

-- The payee of a transaction (seller, owner or the professional's owner).
create function app_private.payment_payee(p_payment_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select pp.owner_id from public.bookings b join public.professional_profiles pp on pp.id = b.professional_id
      where b.id = p.booking_id),
    (select o.seller_id from public.orders o where o.id = p.order_id),
    (select r.owner_id from public.rental_bookings r where r.id = p.rental_booking_id),
    (select s.owner_id from public.space_bookings s where s.id = p.space_booking_id))
  from public.payments p where p.id = p_payment_id;
$$;
revoke all on function app_private.payment_payee(uuid) from public, anon;
grant execute on function app_private.payment_payee(uuid) to authenticated;

create policy payments_payer_read on public.payments for select to authenticated
using (payer_id = (select auth.uid()));
create policy payments_payee_read on public.payments for select to authenticated
using (status not in ('created', 'pending') and app_private.payment_payee(id) = (select auth.uid()));
create policy payments_finance_read on public.payments for select to authenticated
using (app_private.is_finance_staff());
create policy payment_transitions_read on public.payment_transitions for select to authenticated using (true);
create policy payment_events_read on public.payment_events for select to authenticated
using (exists (select 1 from public.payments p where p.id = payment_events.payment_id
  and (p.payer_id = (select auth.uid()) or app_private.is_finance_staff())));
create policy refunds_read on public.refunds for select to authenticated
using (app_private.is_finance_staff() or exists (select 1 from public.payments p where p.id = refunds.payment_id
  and (p.payer_id = (select auth.uid()) or app_private.payment_payee(p.id) = (select auth.uid()))));
create policy payout_accounts_owner_read on public.payout_accounts for select to authenticated
using (owner_id = (select auth.uid()) or app_private.is_finance_staff());
create policy settlements_read on public.settlements for select to authenticated
using (payee_id = (select auth.uid()) or app_private.is_finance_staff());

revoke all on public.payments, public.payment_transitions, public.payment_events, public.webhook_events,
  public.refunds, public.payout_accounts, public.settlements from anon, authenticated;
grant select on public.payment_transitions, public.payment_events, public.refunds, public.settlements to authenticated;
-- Card signatures and failure details stay server-side.
grant select (id, reference, payer_id, transaction_kind, booking_id, order_id, rental_booking_id, space_booking_id,
  purpose, amount_kobo, refunded_kobo, currency, status, channel, card_last4, paid_at, created_at, updated_at)
on public.payments to authenticated;
-- The Paystack recipient code is a payout credential: not readable by clients.
grant select (id, owner_id, bank_code, account_last4, account_name, verified_at, hold_until, active, created_at, updated_at)
on public.payout_accounts to authenticated;

create function app_private.require_service_role() returns void
language plpgsql stable set search_path = '' as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
end;
$$;
revoke all on function app_private.require_service_role() from public, anon, authenticated;

create function app_private.fee(p_key text) returns bigint
language sql stable security definer set search_path = '' as $$
  select (value ->> p_key)::bigint from public.app_config where key = 'fees_v1';
$$;
revoke all on function app_private.fee(text) from public, anon, authenticated;

-- ---------- Payment intents and results ----------

-- Called by the payments Edge Function after it authenticates the user. Prices come
-- from the database. Returns the existing live payment for a repeat.
create function public.create_payment_intent(p_payer_id uuid, p_kind public.transaction_kind,
  p_transaction_id uuid, p_idempotency_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_pay public.payments%rowtype; v_amount bigint; v_purpose public.payment_purpose := 'full';
  v_booking public.bookings%rowtype; v_order public.orders%rowtype; v_rental public.rental_bookings%rowtype;
  v_space public.space_bookings%rowtype; v_paid bigint;
begin
  perform app_private.require_service_role();
  if length(coalesce(p_idempotency_key, '')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode = '22023'; end if;
  select * into v_pay from public.payments where payer_id = p_payer_id and idempotency_key = p_idempotency_key;
  if found then
    if v_pay.transaction_kind <> p_kind or coalesce(v_pay.booking_id, v_pay.order_id, v_pay.rental_booking_id,
      v_pay.space_booking_id) <> p_transaction_id then
      raise exception 'idempotency key reused with different input' using errcode = '22023'; end if;
    return jsonb_build_object('payment_id', v_pay.id, 'reference', v_pay.reference, 'amount_kobo', v_pay.amount_kobo,
      'currency', v_pay.currency, 'status', v_pay.status);
  end if;

  if p_kind = 'booking' then
    select * into v_booking from public.bookings where id = p_transaction_id and deleted_at is null for update;
    if not found or v_booking.customer_id <> p_payer_id then
      raise exception 'booking not found for this customer' using errcode = 'P0002'; end if;
    select coalesce(sum(amount_kobo), 0) into v_paid from public.payments where booking_id = v_booking.id
      and status in ('successful', 'partially_refunded');
    if v_booking.payment_mode = 'pay_full' and v_paid = 0 and v_booking.status = 'awaiting_provider' then
      v_amount := v_booking.amount_kobo;
    elsif v_booking.payment_mode = 'pay_deposit' and v_paid = 0 and v_booking.status = 'awaiting_provider' then
      v_purpose := 'deposit'; v_amount := v_booking.deposit_kobo;
    elsif v_booking.payment_mode in ('pay_deposit', 'pay_on_completion') and v_paid < v_booking.amount_kobo
      and v_booking.status in ('work_completed', 'correction_requested', 'customer_confirmed') then
      v_purpose := case when v_paid = 0 then 'full'::public.payment_purpose else 'balance'::public.payment_purpose end;
      v_amount := v_booking.amount_kobo - v_paid;
    else raise exception 'nothing to pay on this booking right now' using errcode = '22023'; end if;
  elsif p_kind = 'order' then
    select * into v_order from public.orders where id = p_transaction_id for update;
    if not found or v_order.buyer_id <> p_payer_id then raise exception 'order not found' using errcode = 'P0002'; end if;
    if v_order.status <> 'pending_payment' or v_order.pay_by <= now() then
      raise exception 'this order can no longer be paid' using errcode = '22023'; end if;
    v_amount := v_order.total_kobo;
  elsif p_kind = 'rental' then
    select * into v_rental from public.rental_bookings where id = p_transaction_id for update;
    if not found or v_rental.renter_id <> p_payer_id then raise exception 'rental not found' using errcode = 'P0002'; end if;
    if v_rental.status <> 'approved' or v_rental.pay_by <= now() then
      raise exception 'this rental is not waiting for payment' using errcode = '22023'; end if;
    v_amount := v_rental.total_kobo;
  elsif p_kind = 'space_booking' then
    select * into v_space from public.space_bookings where id = p_transaction_id for update;
    if not found or v_space.guest_id <> p_payer_id then raise exception 'space booking not found' using errcode = 'P0002'; end if;
    if v_space.status <> 'approved' or v_space.pay_by <= now() then
      raise exception 'this booking is not waiting for payment' using errcode = '22023'; end if;
    v_amount := v_space.total_kobo;
  else raise exception 'payments for % are not available yet', p_kind using errcode = '0A000'; end if;
  if v_amount <= 0 then raise exception 'nothing to pay' using errcode = '22023'; end if;

  -- Reuse a live, unfinished intent for the same item instead of charging twice.
  select * into v_pay from public.payments
  where coalesce(booking_id, order_id, rental_booking_id, space_booking_id) = p_transaction_id
    and purpose = v_purpose and status in ('created', 'pending', 'successful', 'partially_refunded', 'refunded');
  if found then
    if v_pay.status in ('created', 'pending') and v_pay.payer_id = p_payer_id then
      return jsonb_build_object('payment_id', v_pay.id, 'reference', v_pay.reference, 'amount_kobo', v_pay.amount_kobo,
        'currency', v_pay.currency, 'status', v_pay.status);
    end if;
    raise exception 'this item is already paid' using errcode = '23505';
  end if;

  insert into public.payments(reference, payer_id, transaction_kind, booking_id, order_id, rental_booking_id,
    space_booking_id, purpose, amount_kobo, idempotency_key)
  values ('PM-' || to_char(now() at time zone 'Africa/Lagos', 'YYYY') || '-' ||
      lpad(nextval('public.payment_reference_seq')::text, 6, '0'), p_payer_id, p_kind,
    case when p_kind = 'booking' then p_transaction_id end, case when p_kind = 'order' then p_transaction_id end,
    case when p_kind = 'rental' then p_transaction_id end, case when p_kind = 'space_booking' then p_transaction_id end,
    v_purpose, v_amount, p_idempotency_key)
  returning * into v_pay;
  insert into public.payment_events(payment_id, from_status, to_status, amount_kobo, reason)
  values (v_pay.id, null, 'created', v_amount, 'Payment intent created');
  return jsonb_build_object('payment_id', v_pay.id, 'reference', v_pay.reference, 'amount_kobo', v_pay.amount_kobo,
    'currency', v_pay.currency, 'status', v_pay.status);
end;
$$;
revoke all on function public.create_payment_intent(uuid, public.transaction_kind, uuid, text) from public, anon, authenticated;
grant execute on function public.create_payment_intent(uuid, public.transaction_kind, uuid, text) to service_role;

create function app_private.set_payment_status(p_payment_id uuid, p_to public.payment_status,
  p_amount bigint, p_event_id text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_from public.payment_status;
begin
  select status into v_from from public.payments where id = p_payment_id for update;
  if not exists (select 1 from public.payment_transitions where from_status = v_from and to_status = p_to) then
    raise exception 'invalid payment transition % to %', v_from, p_to using errcode = '22023'; end if;
  update public.payments set status = p_to where id = p_payment_id;
  insert into public.payment_events(payment_id, from_status, to_status, amount_kobo, provider_event_id, reason)
  values (p_payment_id, v_from, p_to, coalesce(p_amount, 0), p_event_id, p_reason);
end;
$$;
revoke all on function app_private.set_payment_status(uuid, public.payment_status, bigint, text, text)
from public, anon, authenticated;

-- After Paystack initialise: pending (checkout opened) or failed (initialise refused).
create function public.mark_payment_initialised(p_payment_id uuid, p_ok boolean, p_reason text default null)
returns public.payment_status language plpgsql security definer set search_path = '' as $$
declare v_status public.payment_status;
begin
  perform app_private.require_service_role();
  select status into v_status from public.payments where id = p_payment_id for update;
  if not found then raise exception 'payment not found' using errcode = 'P0002'; end if;
  if v_status <> 'created' then return v_status; end if;
  if p_ok then
    perform app_private.set_payment_status(p_payment_id, 'pending', null, null, 'Checkout opened');
    return 'pending';
  end if;
  update public.payments set failure_reason = left(coalesce(p_reason, 'initialise failed'), 300) where id = p_payment_id;
  perform app_private.set_payment_status(p_payment_id, 'failed', null, null, 'Checkout could not start');
  return 'failed';
end;
$$;
revoke all on function public.mark_payment_initialised(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.mark_payment_initialised(uuid, boolean, text) to service_role;

-- Webhook intake: true the first time an event is seen, false for a duplicate.
create function public.record_webhook_event(p_provider public.webhook_provider, p_event_id text,
  p_event_type text, p_signature_valid boolean, p_payload_hash text, p_payload jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform app_private.require_service_role();
  insert into public.webhook_events(provider, provider_event_id, event_type, signature_valid, payload_hash, payload)
  values (p_provider, p_event_id, coalesce(p_event_type, 'unknown'), coalesce(p_signature_valid, false),
    p_payload_hash, case when p_signature_valid then p_payload end)
  on conflict (provider, provider_event_id) do nothing
  returning id into v_id;
  return v_id is not null;
end;
$$;
revoke all on function public.record_webhook_event(public.webhook_provider, text, text, boolean, text, jsonb)
from public, anon, authenticated;
grant execute on function public.record_webhook_event(public.webhook_provider, text, text, boolean, text, jsonb)
to service_role;

create function public.mark_webhook_processed(p_provider public.webhook_provider, p_event_id text,
  p_failure_code text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.require_service_role();
  update public.webhook_events set attempts = attempts + 1,
    processed_at = case when p_failure_code is null then now() end, failure_code = p_failure_code
  where provider = p_provider and provider_event_id = p_event_id;
end;
$$;
revoke all on function public.mark_webhook_processed(public.webhook_provider, text, text) from public, anon, authenticated;
grant execute on function public.mark_webhook_processed(public.webhook_provider, text, text) to service_role;

-- Internal refund creator. Auto-approves rule-based refunds; others wait for Finance.
create function app_private.create_refund(p_payment_id uuid, p_amount bigint, p_source public.refund_source,
  p_reason text, p_requested_by uuid, p_request_id uuid, p_key text, p_preapproved boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_pay public.payments%rowtype; v_committed bigint; v_auto boolean; v_id uuid;
begin
  select * into v_pay from public.payments where id = p_payment_id for update;
  if not found then raise exception 'payment not found' using errcode = 'P0002'; end if;
  select id into v_id from public.refunds where payment_id = p_payment_id and idempotency_key = p_key;
  if v_id is not null then return v_id; end if;
  if v_pay.status not in ('successful', 'partially_refunded') then
    raise exception 'only a verified payment can be refunded' using errcode = '22023'; end if;
  select coalesce(sum(amount_kobo), 0) into v_committed from public.refunds
  where payment_id = p_payment_id and status in ('requested', 'approved', 'processing', 'succeeded');
  v_auto := p_preapproved or p_source = 'deposit_return' or
    (p_source in ('customer_cancellation', 'provider_cancellation', 'failed_fulfilment', 'late_payment')
      and v_committed = 0 and p_amount = v_pay.amount_kobo and p_amount < app_private.fee('auto_refund_limit_kobo'));
  insert into public.refunds(payment_id, refund_request_id, amount_kobo, source, status, reason, requested_by,
    approved_by, decided_at, idempotency_key)
  values (p_payment_id, p_request_id, p_amount, p_source,
    case when v_auto then 'approved'::public.refund_status else 'requested'::public.refund_status end,
    p_reason, p_requested_by, case when p_preapproved then p_requested_by end,
    case when v_auto then now() end, p_key)
  returning id into v_id;
  perform app_private.enqueue_service_notice(v_pay.payer_id, 'refund.' ||
    case when v_auto then 'approved' else 'requested' end, v_id);
  return v_id;
end;
$$;
revoke all on function app_private.create_refund(uuid, bigint, public.refund_source, text, uuid, uuid, text, boolean)
from public, anon, authenticated;

-- Verified result from the webhook worker (after Paystack verify), or the requery job.
create function public.apply_payment_result(p_reference text, p_status public.payment_status,
  p_amount_kobo bigint, p_currency text, p_provider_reference text, p_channel text default null,
  p_card_signature text default null, p_card_last4 text default null, p_provider_event_id text default null)
returns public.payment_status language plpgsql security definer set search_path = '' as $$
declare v_pay public.payments%rowtype; v_live boolean := false; v_status text;
begin
  perform app_private.require_service_role();
  select * into v_pay from public.payments where reference = p_reference for update;
  if not found then raise exception 'payment not found' using errcode = 'P0002'; end if;
  if p_status not in ('successful', 'failed', 'abandoned') then
    raise exception 'result must be successful, failed or abandoned' using errcode = '22023'; end if;
  -- Repeats and late failures after success change nothing.
  if v_pay.status not in ('created', 'pending') then return v_pay.status; end if;

  if p_status = 'successful' and (p_amount_kobo is distinct from v_pay.amount_kobo or p_currency is distinct from 'NGN') then
    update public.payments set failure_reason = 'amount or currency mismatch', provider_reference = p_provider_reference
    where id = v_pay.id;
    perform app_private.set_payment_status(v_pay.id, 'failed', p_amount_kobo, p_provider_event_id,
      'Amount or currency did not match; held for Finance');
    perform app_private.raise_fraud_flag(v_pay.payer_id, 'payment_amount_mismatch', 'high',
      'Paystack reported ' || coalesce(p_amount_kobo, 0) || ' ' || coalesce(p_currency, '?') || ' for ' || v_pay.reference,
      'payment', v_pay.id);
    return 'failed';
  end if;
  update public.payments set provider_reference = coalesce(p_provider_reference, provider_reference),
    channel = p_channel, card_signature = p_card_signature, card_last4 = nullif(p_card_last4, ''),
    paid_at = case when p_status = 'successful' then now() end
  where id = v_pay.id;
  perform app_private.set_payment_status(v_pay.id, p_status, p_amount_kobo, p_provider_event_id, 'Verified with Paystack');
  if p_status <> 'successful' then return p_status; end if;

  -- Move the paid item on, or refund at once if it can no longer be served.
  if v_pay.booking_id is not null then
    select status::text into v_status from public.bookings where id = v_pay.booking_id for update;
    if v_status not in ('cancelled', 'no_show', 'resolved') then
      update public.bookings set payment_state = 'paid' where id = v_pay.booking_id and payment_state = 'unpaid';
      v_live := true;
    end if;
  elsif v_pay.order_id is not null then
    select status::text into v_status from public.orders where id = v_pay.order_id for update;
    if v_status = 'pending_payment' then
      perform app_private.apply_order_transition(v_pay.order_id, 'awaiting_seller', 'system', 'Payment verified');
      v_live := true;
    end if;
  elsif v_pay.rental_booking_id is not null then
    select status::text into v_status from public.rental_bookings where id = v_pay.rental_booking_id for update;
    if v_status = 'approved' then
      perform app_private.apply_rental_transition(v_pay.rental_booking_id, 'paid', 'system', 'Payment verified');
      v_live := true;
    end if;
  else
    select status::text into v_status from public.space_bookings where id = v_pay.space_booking_id for update;
    if v_status = 'approved' then
      perform app_private.apply_space_transition(v_pay.space_booking_id, 'confirmed', 'system', 'Payment verified');
      v_live := true;
    end if;
  end if;
  if not v_live then
    perform app_private.create_refund(v_pay.id, v_pay.amount_kobo, 'late_payment',
      'Payment arrived after the item was no longer available', null, null, 'late-payment', true);
  end if;
  perform app_private.enqueue_service_notice(v_pay.payer_id, 'payment.successful', v_pay.id);
  return 'successful';
end;
$$;
revoke all on function public.apply_payment_result(text, public.payment_status, bigint, text, text, text, text, text, text)
from public, anon, authenticated;
grant execute on function public.apply_payment_result(text, public.payment_status, bigint, text, text, text, text, text, text)
to service_role;

-- Cron: checkouts left open for 2 hours are abandoned.
create function public.abandon_stale_payments() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_row record; v_count integer := 0;
begin
  perform app_private.require_service_role();
  for v_row in select id from public.payments where status in ('created', 'pending')
    and created_at <= now() - interval '2 hours' limit 500 for update skip locked loop
    perform app_private.set_payment_status(v_row.id, 'abandoned', null, null, 'Checkout not completed in 2 hours');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.abandon_stale_payments() from public, anon, authenticated;
grant execute on function public.abandon_stale_payments() to service_role;

-- ---------- Refunds ----------

create function public.decide_refund(p_refund_id uuid, p_decision public.refund_status, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_row public.refunds%rowtype;
begin
  if auth.uid() is null or not (app_private.has_staff_role('finance') or app_private.has_staff_role('super_admin')) then
    raise exception 'finance officer required' using errcode = '42501'; end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'decision must be approved or rejected' using errcode = '22023'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'reason required' using errcode = '22023'; end if;
  select * into v_row from public.refunds where id = p_refund_id for update;
  if not found then raise exception 'refund not found' using errcode = 'P0002'; end if;
  if v_row.status not in ('requested', 'failed') or (v_row.status = 'failed' and p_decision <> 'approved') then
    raise exception 'refund already decided' using errcode = '22023'; end if;
  update public.refunds set status = p_decision, approved_by = auth.uid(), decided_at = now() where id = p_refund_id;
  perform public.log_audit('refund.decide', 'refunds', p_refund_id, to_jsonb(v_row),
    (select to_jsonb(r) from public.refunds r where r.id = p_refund_id), p_reason);
  return p_refund_id;
end;
$$;
revoke all on function public.decide_refund(uuid, public.refund_status, text) from public, anon;
grant execute on function public.decide_refund(uuid, public.refund_status, text) to authenticated;

-- Finance decides a Resolution Centre refund request. Approval creates the refund.
create function public.decide_refund_request(p_request_id uuid, p_decision public.refund_request_status,
  p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.refund_requests%rowtype; v_refund uuid;
begin
  if auth.uid() is null or not (app_private.has_staff_role('finance') or app_private.has_staff_role('super_admin')) then
    raise exception 'finance officer required' using errcode = '42501'; end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'decision must be approved or rejected' using errcode = '22023'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'reason required' using errcode = '22023'; end if;
  select * into v_row from public.refund_requests where id = p_request_id for update;
  if not found then raise exception 'refund request not found' using errcode = 'P0002'; end if;
  if v_row.status <> 'pending' then raise exception 'request already decided' using errcode = '22023'; end if;
  if p_decision = 'approved' and v_row.payment_id is null then
    raise exception 'no verified payment is linked to this request' using errcode = '22023'; end if;
  update public.refund_requests set status = p_decision, decided_by = auth.uid(), decided_at = now()
  where id = p_request_id;
  if p_decision = 'approved' then
    v_refund := app_private.create_refund(v_row.payment_id, v_row.amount_kobo, 'resolution_decision',
      v_row.reason, auth.uid(), v_row.id, 'refund-request-' || v_row.id, true);
  end if;
  perform public.log_audit('refund_request.decide', 'refund_requests', p_request_id, to_jsonb(v_row),
    (select to_jsonb(r) from public.refund_requests r where r.id = p_request_id), p_reason);
  return coalesce(v_refund, p_request_id);
end;
$$;
revoke all on function public.decide_refund_request(uuid, public.refund_request_status, text) from public, anon;
grant execute on function public.decide_refund_request(uuid, public.refund_request_status, text) to authenticated;

-- Refund worker: approved -> processing, with what Paystack needs.
create function public.claim_refunds(p_limit integer default 20)
returns table (refund_id uuid, payment_reference text, provider_reference text, amount_kobo bigint)
language plpgsql security definer set search_path = '' as $$
declare v_row record;
begin
  perform app_private.require_service_role();
  for v_row in select r.id, p.reference, p.provider_reference, r.amount_kobo from public.refunds r
    join public.payments p on p.id = r.payment_id where r.status = 'approved'
    order by r.created_at limit least(greatest(coalesce(p_limit, 20), 1), 100) for update of r skip locked loop
    update public.refunds set status = 'processing' where id = v_row.id;
    refund_id := v_row.id; payment_reference := v_row.reference;
    provider_reference := v_row.provider_reference; amount_kobo := v_row.amount_kobo;
    return next;
  end loop;
end;
$$;
revoke all on function public.claim_refunds(integer) from public, anon, authenticated;
grant execute on function public.claim_refunds(integer) to service_role;

create function public.apply_refund_result(p_refund_id uuid, p_status public.refund_status,
  p_provider_reference text, p_reason text default null) returns public.refund_status
language plpgsql security definer set search_path = '' as $$
declare v_row public.refunds%rowtype; v_pay public.payments%rowtype; v_new bigint;
begin
  perform app_private.require_service_role();
  select * into v_row from public.refunds where id = p_refund_id for update;
  if not found then raise exception 'refund not found' using errcode = 'P0002'; end if;
  if p_status not in ('succeeded', 'failed') then
    raise exception 'result must be succeeded or failed' using errcode = '22023'; end if;
  if v_row.status <> 'processing' then return v_row.status; end if;
  update public.refunds set status = p_status, provider_reference = coalesce(p_provider_reference, provider_reference),
    failure_reason = case when p_status = 'failed' then left(coalesce(p_reason, 'refund failed'), 300) end
  where id = p_refund_id;
  if p_status = 'succeeded' then
    select * into v_pay from public.payments where id = v_row.payment_id for update;
    v_new := v_pay.refunded_kobo + v_row.amount_kobo;
    update public.payments set refunded_kobo = v_new where id = v_pay.id;
    perform app_private.set_payment_status(v_pay.id,
      case when v_new = v_pay.amount_kobo then 'refunded'::public.payment_status
        else 'partially_refunded'::public.payment_status end, v_row.amount_kobo, null, 'Refund ' || v_row.id);
    if v_new = v_pay.amount_kobo then
      if v_pay.booking_id is not null and not exists (select 1 from public.payments where booking_id = v_pay.booking_id
        and id <> v_pay.id and status in ('successful', 'partially_refunded')) then
        update public.bookings set payment_state = 'refunded' where id = v_pay.booking_id;
      elsif v_pay.order_id is not null and exists (select 1 from public.orders where id = v_pay.order_id
        and status = 'cancelled') then
        perform app_private.apply_order_transition(v_pay.order_id, 'refunded', 'system', 'Refund completed');
      end if;
    end if;
    perform app_private.enqueue_service_notice(v_pay.payer_id, 'refund.succeeded', p_refund_id);
  end if;
  return p_status;
end;
$$;
revoke all on function public.apply_refund_result(uuid, public.refund_status, text, text) from public, anon, authenticated;
grant execute on function public.apply_refund_result(uuid, public.refund_status, text, text) to service_role;

-- The live payment behind a transaction (verified, not fully refunded).
create function app_private.live_payment(p_kind public.transaction_kind, p_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.payments where status in ('successful', 'partially_refunded') and case p_kind
    when 'booking' then booking_id = p_id when 'order' then order_id = p_id
    when 'rental' then rental_booking_id = p_id when 'space_booking' then space_booking_id = p_id else false end
  order by created_at desc limit 1;
$$;
revoke all on function app_private.live_payment(public.transaction_kind, uuid) from public, anon, authenticated;

-- Cancellation refunds and deposit returns follow the timeline events, which carry the actor.
create function app_private.refund_on_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_pay public.payments%rowtype; v_payment uuid; v_amount bigint; v_source public.refund_source;
  v_deposit bigint; v_claimed bigint; v_start timestamptz; v_customer_cancel boolean;
begin
  if tg_table_name = 'booking_events' then
    if new.to_status::text <> 'cancelled' then return null; end if;
    for v_pay in select * from public.payments where booking_id = new.booking_id
      and status in ('successful', 'partially_refunded') loop
      if v_pay.amount_kobo - v_pay.refunded_kobo <= 0 then continue; end if;
      v_customer_cancel := new.actor_id = (select customer_id from public.bookings where id = new.booking_id);
      perform app_private.create_refund(v_pay.id, v_pay.amount_kobo - v_pay.refunded_kobo,
        case when v_customer_cancel then 'customer_cancellation'::public.refund_source
          else 'provider_cancellation'::public.refund_source end,
        'Booking cancelled before work', new.actor_id, null, 'cancel-' || new.id);
    end loop;
    return null;
  elsif tg_table_name = 'order_events' then
    if new.to_status::text <> 'cancelled' then return null; end if;
    v_payment := app_private.live_payment('order', new.order_id);
    if v_payment is null then return null; end if;
    select amount_kobo - refunded_kobo into v_amount from public.payments where id = v_payment;
    if v_amount <= 0 then return null; end if;
    v_source := case new.actor when 'customer' then 'customer_cancellation'::public.refund_source
      when 'provider' then 'provider_cancellation'::public.refund_source else 'failed_fulfilment'::public.refund_source end;
    perform app_private.create_refund(v_payment, v_amount, v_source, 'Order cancelled', new.actor_id, null, 'cancel-' || new.id);
    return null;
  elsif tg_table_name = 'rental_events' then
    v_payment := app_private.live_payment('rental', new.rental_booking_id);
    if v_payment is null then return null; end if;
    select deposit_kobo, lower(slot)::timestamp at time zone 'Africa/Lagos' into v_deposit, v_start
    from public.rental_bookings where id = new.rental_booking_id;
    if new.to_status::text = 'cancelled' then
      select amount_kobo - refunded_kobo into v_amount from public.payments where id = v_payment;
      -- A renter who cancels within 24 hours of the start keeps only the deposit back.
      if new.actor = 'customer' and v_start <= now() + interval '24 hours' then v_amount := least(v_amount, v_deposit); end if;
      if v_amount > 0 then
        perform app_private.create_refund(v_payment, v_amount,
          case when new.actor = 'customer' then 'customer_cancellation'::public.refund_source
            else 'provider_cancellation'::public.refund_source end,
          'Rental cancelled', new.actor_id, null, 'cancel-' || new.id);
      end if;
    elsif new.to_status::text = 'completed' and v_deposit > 0 then
      select coalesce(sum(claimed_kobo), 0) into v_claimed from public.deposit_claims
      where rental_booking_id = new.rental_booking_id and status in ('accepted', 'auto_accepted');
      if v_deposit - v_claimed > 0 then
        perform app_private.create_refund(v_payment, v_deposit - v_claimed, 'deposit_return',
          'Deposit returned after the rental', null, null, 'deposit-return');
      end if;
    end if;
    return null;
  elsif tg_table_name = 'space_events' then
    v_payment := app_private.live_payment('space_booking', new.space_booking_id);
    if v_payment is null then return null; end if;
    select caution_kobo, lower(slot)::timestamp at time zone 'Africa/Lagos' into v_deposit, v_start
    from public.space_bookings where id = new.space_booking_id;
    if new.to_status::text = 'cancelled' then
      select amount_kobo - refunded_kobo into v_amount from public.payments where id = v_payment;
      if new.actor = 'customer' and v_start <= now() + interval '24 hours' then v_amount := least(v_amount, v_deposit); end if;
      if v_amount > 0 then
        perform app_private.create_refund(v_payment, v_amount,
          case when new.actor = 'customer' then 'customer_cancellation'::public.refund_source
            else 'provider_cancellation'::public.refund_source end,
          'Space booking cancelled', new.actor_id, null, 'cancel-' || new.id);
      end if;
    elsif new.to_status::text = 'completed' and v_deposit > 0 then
      select coalesce(sum(claimed_kobo), 0) into v_claimed from public.deposit_claims
      where space_booking_id = new.space_booking_id and status in ('accepted', 'auto_accepted');
      if v_deposit - v_claimed > 0 then
        perform app_private.create_refund(v_payment, v_deposit - v_claimed, 'deposit_return',
          'Caution returned after the stay', null, null, 'deposit-return');
      end if;
    end if;
    return null;
  end if;
  return null;
end;
$$;
revoke all on function app_private.refund_on_event() from public, anon, authenticated;
create trigger booking_events_refund after insert on public.booking_events
for each row execute function app_private.refund_on_event();
create trigger order_events_refund after insert on public.order_events
for each row execute function app_private.refund_on_event();
create trigger rental_events_refund after insert on public.rental_events
for each row execute function app_private.refund_on_event();
create trigger space_events_refund after insert on public.space_events
for each row execute function app_private.refund_on_event();

-- B3 refused to cancel a paid booking until a refund existed. Cancellation now creates
-- the refund itself (above), so the guard is lifted; every other rule is unchanged.
create or replace function app_private.apply_booking_transition(p_booking_id uuid, p_to public.booking_status,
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

-- ---------- Payout accounts ----------

-- The payout Edge Function re-authenticates the owner, resolves the account with Paystack
-- and checks the name before calling this. A change holds payouts for 24 hours.
create function public.set_payout_account(p_owner_id uuid, p_bank_code text, p_account_last4 text,
  p_account_name text, p_recipient_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_prev public.payout_accounts%rowtype; v_id uuid;
begin
  perform app_private.require_service_role();
  if not exists (select 1 from public.profiles where id = p_owner_id and deleted_at is null) then
    raise exception 'account not found' using errcode = 'P0002'; end if;
  select * into v_prev from public.payout_accounts where owner_id = p_owner_id and active for update;
  if found then update public.payout_accounts set active = false where id = v_prev.id; end if;
  insert into public.payout_accounts(owner_id, bank_code, account_last4, account_name, recipient_code,
    verified_at, hold_until)
  values (p_owner_id, p_bank_code, p_account_last4, trim(p_account_name), p_recipient_code, now(),
    case when v_prev.id is not null then now() + interval '24 hours' end)
  returning id into v_id;
  perform public.log_audit('payout_account.set', 'payout_accounts', v_id,
    case when v_prev.id is not null then jsonb_build_object('previous_id', v_prev.id, 'last4', v_prev.account_last4) end,
    jsonb_build_object('bank_code', p_bank_code, 'last4', p_account_last4),
    'Payout account verified with Paystack');
  perform app_private.enqueue_service_notice(p_owner_id, 'payout.account_changed', v_id);
  return v_id;
end;
$$;
revoke all on function public.set_payout_account(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.set_payout_account(uuid, text, text, text, text) to service_role;

-- ---------- Settlements ----------

create function app_private.commission_kobo(p_kind public.transaction_kind, p_gross bigint, p_fee_base bigint,
  p_used_only boolean) returns bigint
language plpgsql stable security definer set search_path = '' as $$
declare v bigint;
begin
  if p_kind = 'booking' then
    v := greatest(app_private.fee('service_commission_min_kobo'),
      least(app_private.fee('service_commission_cap_kobo'), p_fee_base * app_private.fee('service_commission_bps') / 10000));
  elsif p_kind = 'order' then
    v := case when p_used_only and p_fee_base < app_private.fee('used_free_below_kobo') then 0
      when p_used_only then p_fee_base * app_private.fee('used_commission_bps') / 10000
      else p_fee_base * app_private.fee('store_commission_bps') / 10000 end;
  elsif p_kind = 'rental' then v := p_fee_base * app_private.fee('rental_fee_bps') / 10000;
  else v := p_fee_base * app_private.fee('space_fee_bps') / 10000; end if;
  return least(v, p_gross);
end;
$$;
revoke all on function app_private.commission_kobo(public.transaction_kind, bigint, bigint, boolean)
from public, anon, authenticated;

-- Net captured money for one transaction after every committed refund.
create function app_private.net_captured(p_kind public.transaction_kind, p_id uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(p.amount_kobo), 0) - coalesce((select sum(r.amount_kobo) from public.refunds r
      join public.payments p2 on p2.id = r.payment_id
      where r.status in ('approved', 'processing', 'succeeded') and case p_kind
        when 'booking' then p2.booking_id = p_id when 'order' then p2.order_id = p_id
        when 'rental' then p2.rental_booking_id = p_id else p2.space_booking_id = p_id end), 0)
  from public.payments p where p.status in ('successful', 'partially_refunded', 'refunded') and case p_kind
    when 'booking' then p.booking_id = p_id when 'order' then p.order_id = p_id
    when 'rental' then p.rental_booking_id = p_id else p.space_booking_id = p_id end;
$$;
revoke all on function app_private.net_captured(public.transaction_kind, uuid) from public, anon, authenticated;

create function app_private.has_open_money_question(p_kind public.transaction_kind, p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.refunds r join public.payments p on p.id = r.payment_id
      where r.status = 'requested' and case p_kind when 'booking' then p.booking_id = p_id
        when 'order' then p.order_id = p_id when 'rental' then p.rental_booking_id = p_id
        else p.space_booking_id = p_id end)
    or exists (select 1 from public.refund_requests q join public.payments p on p.id = q.payment_id
      where q.status = 'pending' and case p_kind when 'booking' then p.booking_id = p_id
        when 'order' then p.order_id = p_id when 'rental' then p.rental_booking_id = p_id
        else p.space_booking_id = p_id end);
$$;
revoke all on function app_private.has_open_money_question(public.transaction_kind, uuid) from public, anon, authenticated;

create function app_private.insert_settlement(p_kind public.transaction_kind, p_id uuid, p_payee uuid,
  p_fee_base bigint, p_used_only boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_gross bigint; v_commission bigint;
begin
  if app_private.has_open_money_question(p_kind, p_id) then return false; end if;
  v_gross := app_private.net_captured(p_kind, p_id);
  if v_gross <= 0 then return false; end if;
  v_commission := app_private.commission_kobo(p_kind, v_gross, least(p_fee_base, v_gross), p_used_only);
  if v_gross - v_commission <= 0 then return false; end if;
  insert into public.settlements(reference, payee_id, transaction_kind, booking_id, order_id, rental_booking_id,
    space_booking_id, gross_kobo, commission_kobo, amount_kobo)
  values ('ST-' || to_char(now() at time zone 'Africa/Lagos', 'YYYY') || '-' ||
      lpad(nextval('public.settlement_reference_seq')::text, 6, '0'), p_payee, p_kind,
    case when p_kind = 'booking' then p_id end, case when p_kind = 'order' then p_id end,
    case when p_kind = 'rental' then p_id end, case when p_kind = 'space_booking' then p_id end,
    v_gross, v_commission, v_gross - v_commission);
  perform app_private.enqueue_service_notice(p_payee, 'settlement.scheduled', p_id);
  return true;
end;
$$;
revoke all on function app_private.insert_settlement(public.transaction_kind, uuid, uuid, bigint, boolean)
from public, anon, authenticated;

-- Cron (daily): schedule payouts for finished transactions with no hold.
create function public.schedule_settlements() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_row record; v_count integer := 0;
begin
  perform app_private.require_service_role();
  for v_row in select b.id, pp.owner_id, b.amount_kobo from public.bookings b
    join public.professional_profiles pp on pp.id = b.professional_id
    where b.status in ('customer_confirmed', 'reviewed', 'resolved') and not b.settlement_hold
      and not exists (select 1 from public.settlements s where s.booking_id = b.id)
      and not exists (select 1 from public.disputes d where d.booking_id = b.id and d.status <> 'closed')
    limit 500 loop
    if app_private.insert_settlement('booking', v_row.id, v_row.owner_id, v_row.amount_kobo, false) then
      v_count := v_count + 1; end if;
  end loop;
  for v_row in select o.id, o.seller_id, o.subtotal_kobo, o.store_id is null as used_only from public.orders o
    where o.status in ('customer_confirmed', 'resolved') and not o.settlement_hold
      and not exists (select 1 from public.settlements s where s.order_id = o.id)
    limit 500 loop
    if app_private.insert_settlement('order', v_row.id, v_row.seller_id, v_row.subtotal_kobo, v_row.used_only) then
      v_count := v_count + 1; end if;
  end loop;
  for v_row in select r.id, r.owner_id, r.fee_kobo from public.rental_bookings r
    where r.status in ('completed', 'resolved') and not r.settlement_hold
      and not exists (select 1 from public.settlements s where s.rental_booking_id = r.id)
    limit 500 loop
    if app_private.insert_settlement('rental', v_row.id, v_row.owner_id, v_row.fee_kobo, false) then
      v_count := v_count + 1; end if;
  end loop;
  for v_row in select s.id, s.owner_id, s.fee_kobo from public.space_bookings s
    where s.status in ('completed', 'resolved') and not s.settlement_hold
      and not exists (select 1 from public.settlements x where x.space_booking_id = s.id)
    limit 500 loop
    if app_private.insert_settlement('space_booking', v_row.id, v_row.owner_id, v_row.fee_kobo, false) then
      v_count := v_count + 1; end if;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.schedule_settlements() from public, anon, authenticated;
grant execute on function public.schedule_settlements() to service_role;

-- Payout worker: settlements for payees with a verified, unheld account and at least the
-- minimum payout due. Marks them processing and returns the transfer details.
create function public.claim_due_settlements(p_limit integer default 50)
returns table (settlement_id uuid, reference text, payee_id uuid, amount_kobo bigint, recipient_code text)
language plpgsql security definer set search_path = '' as $$
declare v_row record;
begin
  perform app_private.require_service_role();
  for v_row in select s.id, s.reference, s.payee_id, s.amount_kobo, a.id as account_id, a.recipient_code
    from public.settlements s join public.payout_accounts a on a.owner_id = s.payee_id and a.active
    where (s.status = 'scheduled' or (s.status = 'failed' and s.attempts < 5 and s.updated_at < now() - interval '1 hour'))
      and (a.hold_until is null or a.hold_until <= now())
      and (select sum(x.amount_kobo) from public.settlements x where x.payee_id = s.payee_id
        and x.status in ('scheduled', 'failed')) >= app_private.fee('min_payout_kobo')
    order by s.created_at limit least(greatest(coalesce(p_limit, 50), 1), 200) for update of s skip locked loop
    update public.settlements set status = 'processing', payout_account_id = v_row.account_id,
      attempts = attempts + 1 where id = v_row.id;
    settlement_id := v_row.id; reference := v_row.reference; payee_id := v_row.payee_id;
    amount_kobo := v_row.amount_kobo; recipient_code := v_row.recipient_code;
    return next;
  end loop;
end;
$$;
revoke all on function public.claim_due_settlements(integer) from public, anon, authenticated;
grant execute on function public.claim_due_settlements(integer) to service_role;

create function public.apply_settlement_result(p_settlement_id uuid, p_status public.settlement_status,
  p_provider_reference text, p_reason text default null) returns public.settlement_status
language plpgsql security definer set search_path = '' as $$
declare v_row public.settlements%rowtype;
begin
  perform app_private.require_service_role();
  select * into v_row from public.settlements where id = p_settlement_id for update;
  if not found then raise exception 'settlement not found' using errcode = 'P0002'; end if;
  if p_status not in ('paid', 'failed') then raise exception 'result must be paid or failed' using errcode = '22023'; end if;
  if v_row.status <> 'processing' then return v_row.status; end if;
  update public.settlements set status = p_status, provider_reference = coalesce(p_provider_reference, provider_reference),
    paid_at = case when p_status = 'paid' then now() end,
    failure_reason = case when p_status = 'failed' then left(coalesce(p_reason, 'transfer failed'), 300) end
  where id = p_settlement_id;
  perform public.log_audit('settlement.' || p_status::text, 'settlements', p_settlement_id, to_jsonb(v_row),
    (select to_jsonb(s) from public.settlements s where s.id = p_settlement_id),
    coalesce(p_reason, 'Paystack transfer ' || p_status::text));
  perform app_private.enqueue_service_notice(v_row.payee_id, 'settlement.' || p_status::text, p_settlement_id);
  return p_status;
end;
$$;
revoke all on function public.apply_settlement_result(uuid, public.settlement_status, text, text) from public, anon, authenticated;
grant execute on function public.apply_settlement_result(uuid, public.settlement_status, text, text) to service_role;

select cron.schedule('proximart-abandon-payments', '*/30 * * * *', 'select public.abandon_stale_payments()');
select cron.schedule('proximart-schedule-settlements', '0 3 * * *', 'select public.schedule_settlements()');

-- The money worker records Paystack's refund id while a refund is still processing, so it
-- can poll the outcome later. Only once, and only while processing.
create function public.note_refund_provider_reference(p_refund_id uuid, p_provider_reference text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.require_service_role();
  update public.refunds set provider_reference = p_provider_reference
  where id = p_refund_id and status = 'processing' and provider_reference is null;
  return found;
end;
$$;
revoke all on function public.note_refund_provider_reference(uuid, text) from public, anon, authenticated;
grant execute on function public.note_refund_provider_reference(uuid, text) to service_role;

-- Scheduling the money worker (refunds and payouts) mirrors the storage worker: pg_net with
-- Vault secrets `proximart_project_url` and `proximart_money_worker_secret`; without them the
-- job does nothing. It runs only when there is money work waiting.
create function app_private.invoke_money_worker() returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_secret text;
begin
  if not exists (select 1 from public.refunds where status in ('approved', 'processing'))
    and not exists (select 1 from public.settlements where status in ('scheduled', 'processing', 'failed')) then
    return null; end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'proximart_project_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'proximart_money_worker_secret';
  if v_url is null or v_secret is null then return null; end if;
  return net.http_post(url := rtrim(v_url, '/') || '/functions/v1/money-worker',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-worker-secret', v_secret),
    body := '{}'::jsonb, timeout_milliseconds := 60000);
end;
$$;
revoke all on function app_private.invoke_money_worker() from public, anon, authenticated;
select cron.schedule('proximart-money-worker', '*/15 * * * *', 'select app_private.invoke_money_worker()');
