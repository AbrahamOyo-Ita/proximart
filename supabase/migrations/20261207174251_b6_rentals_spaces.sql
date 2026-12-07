-- B6: equipment rentals and space bookings (PRD 10, 11). Both stay behind the
-- `rentals` and `spaces` feature flags (off): listings can be prepared, but no booking
-- can be requested until the flag is on.
--
-- Flow: requested -> owner approves (spaces with instant_book are approved at once) ->
-- the renter pays within 24 hours (payments migration) -> handover with photo evidence
-- from both sides -> return -> the owner either completes (full deposit back) or files an
-- itemised deposit claim within 24 hours; the renter accepts it or opens a case within
-- 72 hours, otherwise it is accepted automatically. Overlapping active bookings for the
-- same item are refused by an exclusion constraint, so two approvals can never race.

create type public.rental_status as enum
  ('requested', 'approved', 'declined', 'expired', 'paid', 'handed_over', 'active', 'overdue',
   'returned', 'deposit_claim', 'completed', 'cancelled', 'disputed', 'resolved');
create type public.space_booking_status as enum
  ('requested', 'approved', 'declined', 'expired', 'confirmed', 'checked_in', 'checked_out',
   'deposit_claim', 'completed', 'cancelled', 'disputed', 'resolved');
create type public.evidence_phase as enum ('handover', 'return');
create type public.deposit_claim_status as enum ('submitted', 'accepted', 'auto_accepted', 'disputed');

create table public.rental_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,79}$'),
  title text not null check (length(trim(title)) between 3 and 120),
  description text not null default '' check (length(description) <= 4000),
  category text not null check (category ~ '^[a-z][a-z_]{2,39}$'),
  city_id uuid not null references public.cities(id) on delete restrict,
  area_id uuid not null,
  daily_kobo bigint not null check (daily_kobo > 0),
  deposit_kobo bigint not null default 0 check (deposit_kobo >= 0),
  late_fee_per_day_kobo bigint not null default 0 check (late_fee_per_day_kobo >= 0),
  min_days integer not null default 1 check (min_days between 1 and 30),
  max_days integer not null default 14 check (max_days between 1 and 90),
  rules text not null default '' check (length(rules) <= 2000),
  status public.listing_status not null default 'draft' check (status in ('draft', 'active', 'paused', 'removed')),
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rental_items_area_city_fk foreign key (area_id, city_id) references public.areas(id, city_id) on delete restrict,
  constraint rental_items_days check (max_days >= min_days)
);
create index rental_items_owner on public.rental_items(owner_id);
create index rental_items_city_status on public.rental_items(city_id, category, status);
create index rental_items_area on public.rental_items(area_id, city_id);
create trigger rental_items_updated_at before update on public.rental_items
for each row execute function public.set_updated_at();

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,79}$'),
  name text not null check (length(trim(name)) between 3 and 120),
  space_type text not null check (space_type ~ '^[a-z][a-z_]{2,39}$'),
  description text not null default '' check (length(description) <= 4000),
  city_id uuid not null references public.cities(id) on delete restrict,
  area_id uuid not null,
  capacity integer not null check (capacity between 1 and 5000),
  price_per_day_kobo bigint not null check (price_per_day_kobo > 0),
  cleaning_fee_kobo bigint not null default 0 check (cleaning_fee_kobo >= 0),
  caution_kobo bigint not null default 0 check (caution_kobo >= 0),
  min_days integer not null default 1 check (min_days between 1 and 30),
  max_days integer not null default 14 check (max_days between 1 and 90),
  instant_book boolean not null default false,
  rules text not null default '' check (length(rules) <= 2000),
  status public.listing_status not null default 'draft' check (status in ('draft', 'active', 'paused', 'removed')),
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint spaces_area_city_fk foreign key (area_id, city_id) references public.areas(id, city_id) on delete restrict,
  constraint spaces_days check (max_days >= min_days)
);
create index spaces_owner on public.spaces(owner_id);
create index spaces_city_status on public.spaces(city_id, space_type, status);
create index spaces_area on public.spaces(area_id, city_id);
create trigger spaces_updated_at before update on public.spaces
for each row execute function public.set_updated_at();

create sequence public.rental_reference_seq;
create sequence public.space_reference_seq;
revoke all on sequence public.rental_reference_seq, public.space_reference_seq from public, anon, authenticated;

create table public.rental_bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^RN-[0-9]{4}-[0-9]{6,}$'),
  rental_item_id uuid not null references public.rental_items(id) on delete restrict,
  renter_id uuid not null references public.profiles(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  slot daterange not null check (not isempty(slot) and lower_inc(slot) and not upper_inc(slot)),
  status public.rental_status not null default 'requested',
  fee_kobo bigint not null check (fee_kobo > 0),
  deposit_kobo bigint not null check (deposit_kobo >= 0),
  total_kobo bigint not null,
  respond_by timestamptz not null,
  pay_by timestamptz,
  handed_over_at timestamptz,
  returned_at timestamptz,
  closed_at timestamptz,
  settlement_hold boolean not null default false,
  settlement_hold_dispute_id uuid references public.disputes(id) on delete restrict,
  idempotency_key text not null check (length(idempotency_key) between 8 and 120),
  input_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (renter_id, idempotency_key),
  constraint rental_bookings_distinct_parties check (renter_id <> owner_id),
  constraint rental_bookings_total check (total_kobo = fee_kobo + deposit_kobo),
  constraint rental_bookings_hold_link check (settlement_hold = (settlement_hold_dispute_id is not null)),
  constraint rental_bookings_no_overlap exclude using gist (rental_item_id with =, slot with &&)
    where (status in ('approved', 'paid', 'handed_over', 'active', 'overdue'))
);
create index rental_bookings_item on public.rental_bookings(rental_item_id, status);
create index rental_bookings_renter on public.rental_bookings(renter_id, created_at desc);
create index rental_bookings_owner on public.rental_bookings(owner_id, status, created_at desc);
create index rental_bookings_hold on public.rental_bookings(settlement_hold_dispute_id);
create trigger rental_bookings_updated_at before update on public.rental_bookings
for each row execute function public.set_updated_at();

create table public.space_bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^SP-[0-9]{4}-[0-9]{6,}$'),
  space_id uuid not null references public.spaces(id) on delete restrict,
  guest_id uuid not null references public.profiles(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  slot daterange not null check (not isempty(slot) and lower_inc(slot) and not upper_inc(slot)),
  guests integer not null check (guests >= 1),
  status public.space_booking_status not null default 'requested',
  fee_kobo bigint not null check (fee_kobo > 0),
  caution_kobo bigint not null check (caution_kobo >= 0),
  total_kobo bigint not null,
  respond_by timestamptz not null,
  pay_by timestamptz,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  closed_at timestamptz,
  settlement_hold boolean not null default false,
  settlement_hold_dispute_id uuid references public.disputes(id) on delete restrict,
  idempotency_key text not null check (length(idempotency_key) between 8 and 120),
  input_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (guest_id, idempotency_key),
  constraint space_bookings_distinct_parties check (guest_id <> owner_id),
  constraint space_bookings_total check (total_kobo = fee_kobo + caution_kobo),
  constraint space_bookings_hold_link check (settlement_hold = (settlement_hold_dispute_id is not null)),
  constraint space_bookings_no_overlap exclude using gist (space_id with =, slot with &&)
    where (status in ('approved', 'confirmed', 'checked_in'))
);
create index space_bookings_space on public.space_bookings(space_id, status);
create index space_bookings_guest on public.space_bookings(guest_id, created_at desc);
create index space_bookings_owner on public.space_bookings(owner_id, status, created_at desc);
create index space_bookings_hold on public.space_bookings(settlement_hold_dispute_id);
create trigger space_bookings_updated_at before update on public.space_bookings
for each row execute function public.set_updated_at();

create table public.rental_transitions (
  id uuid primary key default gen_random_uuid(),
  from_status public.rental_status not null,
  to_status public.rental_status not null,
  actor public.trade_actor not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (from_status, to_status, actor)
);
create trigger rental_transitions_updated_at before update on public.rental_transitions
for each row execute function public.set_updated_at();
insert into public.rental_transitions(from_status, to_status, actor) values
('requested', 'approved', 'provider'), ('requested', 'declined', 'provider'),
('requested', 'expired', 'system'), ('requested', 'cancelled', 'customer'),
('approved', 'paid', 'system'), ('approved', 'expired', 'system'),
('approved', 'cancelled', 'customer'), ('approved', 'cancelled', 'provider'),
('paid', 'handed_over', 'provider'), ('paid', 'cancelled', 'customer'), ('paid', 'cancelled', 'provider'),
('handed_over', 'active', 'customer'), ('handed_over', 'disputed', 'customer'),
('active', 'overdue', 'system'), ('active', 'returned', 'provider'),
('active', 'disputed', 'customer'), ('active', 'disputed', 'provider'),
('overdue', 'returned', 'provider'), ('overdue', 'disputed', 'provider'),
('returned', 'completed', 'provider'), ('returned', 'completed', 'system'),
('returned', 'deposit_claim', 'provider'),
('deposit_claim', 'completed', 'customer'), ('deposit_claim', 'completed', 'system'),
('deposit_claim', 'disputed', 'customer'),
('disputed', 'resolved', 'resolution');

create table public.space_transitions (
  id uuid primary key default gen_random_uuid(),
  from_status public.space_booking_status not null,
  to_status public.space_booking_status not null,
  actor public.trade_actor not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (from_status, to_status, actor)
);
create trigger space_transitions_updated_at before update on public.space_transitions
for each row execute function public.set_updated_at();
insert into public.space_transitions(from_status, to_status, actor) values
('requested', 'approved', 'provider'), ('requested', 'approved', 'system'),
('requested', 'declined', 'provider'), ('requested', 'expired', 'system'), ('requested', 'cancelled', 'customer'),
('approved', 'confirmed', 'system'), ('approved', 'expired', 'system'),
('approved', 'cancelled', 'customer'), ('approved', 'cancelled', 'provider'),
('confirmed', 'checked_in', 'customer'), ('confirmed', 'checked_in', 'provider'),
('confirmed', 'cancelled', 'customer'), ('confirmed', 'cancelled', 'provider'),
('checked_in', 'checked_out', 'customer'), ('checked_in', 'checked_out', 'provider'),
('checked_in', 'disputed', 'customer'), ('checked_in', 'disputed', 'provider'),
('checked_out', 'completed', 'provider'), ('checked_out', 'completed', 'system'),
('checked_out', 'deposit_claim', 'provider'), ('checked_out', 'disputed', 'customer'),
('deposit_claim', 'completed', 'customer'), ('deposit_claim', 'completed', 'system'),
('deposit_claim', 'disputed', 'customer'),
('disputed', 'resolved', 'resolution');

create table public.rental_events (
  id uuid primary key default gen_random_uuid(),
  rental_booking_id uuid not null references public.rental_bookings(id) on delete restrict,
  from_status public.rental_status,
  to_status public.rental_status not null,
  actor public.trade_actor not null,
  actor_id uuid references public.profiles(id) on delete restrict,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index rental_events_booking on public.rental_events(rental_booking_id, created_at, id);
create index rental_events_actor on public.rental_events(actor_id);
create trigger rental_events_updated_at before update on public.rental_events
for each row execute function public.set_updated_at();
create trigger rental_events_append_only before update or delete on public.rental_events
for each row execute function app_private.reject_append_only_change();

create table public.space_events (
  id uuid primary key default gen_random_uuid(),
  space_booking_id uuid not null references public.space_bookings(id) on delete restrict,
  from_status public.space_booking_status,
  to_status public.space_booking_status not null,
  actor public.trade_actor not null,
  actor_id uuid references public.profiles(id) on delete restrict,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index space_events_booking on public.space_events(space_booking_id, created_at, id);
create index space_events_actor on public.space_events(actor_id);
create trigger space_events_updated_at before update on public.space_events
for each row execute function public.set_updated_at();
create trigger space_events_append_only before update or delete on public.space_events
for each row execute function app_private.reject_append_only_change();

-- Photo or video proof at handover and return. Append-only: evidence is never edited.
create table public.handover_evidence (
  id uuid primary key default gen_random_uuid(),
  rental_booking_id uuid references public.rental_bookings(id) on delete restrict,
  space_booking_id uuid references public.space_bookings(id) on delete restrict,
  phase public.evidence_phase not null,
  uploader_id uuid not null references public.profiles(id) on delete restrict,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'video/mp4',
    'video/webm', 'video/quicktime')),
  size_bytes bigint not null check (size_bytes between 1 and 31457280),
  note text check (note is null or length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint handover_evidence_one_booking check (num_nonnulls(rental_booking_id, space_booking_id) = 1)
);
create index handover_evidence_rental on public.handover_evidence(rental_booking_id, phase, created_at);
create index handover_evidence_space on public.handover_evidence(space_booking_id, phase, created_at);
create index handover_evidence_uploader on public.handover_evidence(uploader_id);
create trigger handover_evidence_updated_at before update on public.handover_evidence
for each row execute function public.set_updated_at();
create trigger handover_evidence_append_only before update or delete on public.handover_evidence
for each row execute function app_private.reject_append_only_change();

create table public.deposit_claims (
  id uuid primary key default gen_random_uuid(),
  rental_booking_id uuid unique references public.rental_bookings(id) on delete restrict,
  space_booking_id uuid unique references public.space_bookings(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  claimed_kobo bigint not null check (claimed_kobo > 0),
  note text not null check (length(trim(note)) between 10 and 1000),
  status public.deposit_claim_status not null default 'submitted',
  respond_by timestamptz not null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deposit_claims_one_booking check (num_nonnulls(rental_booking_id, space_booking_id) = 1)
);
create index deposit_claims_owner on public.deposit_claims(owner_id);
create index deposit_claims_customer on public.deposit_claims(customer_id);
create index deposit_claims_due on public.deposit_claims(respond_by) where status = 'submitted';
create trigger deposit_claims_updated_at before update on public.deposit_claims
for each row execute function public.set_updated_at();

create table public.deposit_claim_lines (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.deposit_claims(id) on delete restrict,
  label text not null check (length(trim(label)) between 3 and 120),
  amount_kobo bigint not null check (amount_kobo > 0),
  sort_order integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (claim_id, sort_order)
);
create trigger deposit_claim_lines_updated_at before update on public.deposit_claim_lines
for each row execute function public.set_updated_at();
create trigger deposit_claim_lines_append_only before update or delete on public.deposit_claim_lines
for each row execute function app_private.reject_append_only_change();

alter table public.rental_items enable row level security;
alter table public.spaces enable row level security;
alter table public.rental_bookings enable row level security;
alter table public.space_bookings enable row level security;
alter table public.rental_transitions enable row level security;
alter table public.space_transitions enable row level security;
alter table public.rental_events enable row level security;
alter table public.space_events enable row level security;
alter table public.handover_evidence enable row level security;
alter table public.deposit_claims enable row level security;
alter table public.deposit_claim_lines enable row level security;

create policy rental_items_public_read on public.rental_items for select to anon, authenticated
using (status = 'active' and deleted_at is null);
create policy rental_items_owner_read on public.rental_items for select to authenticated
using (owner_id = (select auth.uid()));
create policy spaces_public_read on public.spaces for select to anon, authenticated
using (status = 'active' and deleted_at is null);
create policy spaces_owner_read on public.spaces for select to authenticated
using (owner_id = (select auth.uid()));
create policy rental_bookings_party_read on public.rental_bookings for select to authenticated
using ((select auth.uid()) in (renter_id, owner_id));
create policy space_bookings_party_read on public.space_bookings for select to authenticated
using ((select auth.uid()) in (guest_id, owner_id));
create policy rental_bookings_staff_read on public.rental_bookings for select to authenticated
using (app_private.has_staff_role('finance') or app_private.has_staff_role('admin')
  or app_private.has_staff_role('super_admin') or (settlement_hold_dispute_id is not null
    and app_private.can_access_case(settlement_hold_dispute_id)));
create policy space_bookings_staff_read on public.space_bookings for select to authenticated
using (app_private.has_staff_role('finance') or app_private.has_staff_role('admin')
  or app_private.has_staff_role('super_admin') or (settlement_hold_dispute_id is not null
    and app_private.can_access_case(settlement_hold_dispute_id)));
create policy rental_transitions_read on public.rental_transitions for select to authenticated using (true);
create policy space_transitions_read on public.space_transitions for select to authenticated using (true);
create policy rental_events_party_read on public.rental_events for select to authenticated
using (exists (select 1 from public.rental_bookings b where b.id = rental_events.rental_booking_id
  and (select auth.uid()) in (b.renter_id, b.owner_id)));
create policy space_events_party_read on public.space_events for select to authenticated
using (exists (select 1 from public.space_bookings b where b.id = space_events.space_booking_id
  and (select auth.uid()) in (b.guest_id, b.owner_id)));

create function app_private.is_handover_party(p_rental uuid, p_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.rental_bookings b where b.id = p_rental
      and (select auth.uid()) in (b.renter_id, b.owner_id))
    or exists (select 1 from public.space_bookings b where b.id = p_space
      and (select auth.uid()) in (b.guest_id, b.owner_id));
$$;
revoke all on function app_private.is_handover_party(uuid, uuid) from public, anon;
grant execute on function app_private.is_handover_party(uuid, uuid) to authenticated;

-- Staff on a case about the booking read its evidence.
create function app_private.can_access_handover_case(p_rental uuid, p_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.rental_bookings b where b.id = p_rental
      and b.settlement_hold_dispute_id is not null and app_private.can_access_case(b.settlement_hold_dispute_id))
    or exists (select 1 from public.space_bookings b where b.id = p_space
      and b.settlement_hold_dispute_id is not null and app_private.can_access_case(b.settlement_hold_dispute_id));
$$;
revoke all on function app_private.can_access_handover_case(uuid, uuid) from public, anon;
grant execute on function app_private.can_access_handover_case(uuid, uuid) to authenticated;

create policy handover_evidence_party_read on public.handover_evidence for select to authenticated
using (app_private.is_handover_party(rental_booking_id, space_booking_id)
  or app_private.can_access_handover_case(rental_booking_id, space_booking_id));
create policy deposit_claims_party_read on public.deposit_claims for select to authenticated
using ((select auth.uid()) in (owner_id, customer_id)
  or app_private.can_access_handover_case(rental_booking_id, space_booking_id));
create policy deposit_claim_lines_party_read on public.deposit_claim_lines for select to authenticated
using (exists (select 1 from public.deposit_claims c where c.id = deposit_claim_lines.claim_id
  and ((select auth.uid()) in (c.owner_id, c.customer_id)
    or app_private.can_access_handover_case(c.rental_booking_id, c.space_booking_id))));

-- B5 left handover files readable by their uploader only; both parties and the case
-- officer can now read them once they are linked to a booking.
create policy handover_evidence_party_object_read on storage.objects for select to authenticated
using (bucket_id = 'handover-evidence' and exists (select 1 from public.handover_evidence e
  where e.storage_path = storage.objects.name
    and (app_private.is_handover_party(e.rental_booking_id, e.space_booking_id)
      or app_private.can_access_handover_case(e.rental_booking_id, e.space_booking_id))));

revoke all on public.rental_items, public.spaces, public.rental_bookings, public.space_bookings,
  public.rental_transitions, public.space_transitions, public.rental_events, public.space_events,
  public.handover_evidence, public.deposit_claims, public.deposit_claim_lines from anon, authenticated;
grant select on public.rental_items, public.spaces to anon, authenticated;
grant select on public.rental_bookings, public.space_bookings, public.rental_transitions,
  public.space_transitions, public.rental_events, public.space_events, public.handover_evidence,
  public.deposit_claims, public.deposit_claim_lines to authenticated;

-- ---------- Listings ----------

-- p_item: {"slug","title","description","category","city_id","area_id","daily_kobo","deposit_kobo",
--   "late_fee_per_day_kobo","min_days","max_days","rules","status"}
create function public.save_rental_item(p_item_id uuid, p_item jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_status public.listing_status;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and deleted_at is null) then
    raise exception 'active account required' using errcode = '42501'; end if;
  if jsonb_typeof(p_item) is distinct from 'object' then raise exception 'details required' using errcode = '22023'; end if;
  v_status := coalesce(p_item ->> 'status', 'draft')::public.listing_status;
  perform app_private.assert_owner_status(v_status);
  if p_item_id is null then
    insert into public.rental_items(owner_id, slug, title, description, category, city_id, area_id, daily_kobo,
      deposit_kobo, late_fee_per_day_kobo, min_days, max_days, rules, status)
    values (v_uid, p_item ->> 'slug', trim(p_item ->> 'title'), coalesce(p_item ->> 'description', ''),
      p_item ->> 'category', (p_item ->> 'city_id')::uuid, (p_item ->> 'area_id')::uuid,
      (p_item ->> 'daily_kobo')::bigint, coalesce((p_item ->> 'deposit_kobo')::bigint, 0),
      coalesce((p_item ->> 'late_fee_per_day_kobo')::bigint, 0), coalesce((p_item ->> 'min_days')::integer, 1),
      coalesce((p_item ->> 'max_days')::integer, 14), coalesce(p_item ->> 'rules', ''), v_status)
    returning id into v_id;
  else
    update public.rental_items set title = coalesce(trim(p_item ->> 'title'), title),
      description = coalesce(p_item ->> 'description', description),
      daily_kobo = coalesce((p_item ->> 'daily_kobo')::bigint, daily_kobo),
      deposit_kobo = coalesce((p_item ->> 'deposit_kobo')::bigint, deposit_kobo),
      late_fee_per_day_kobo = coalesce((p_item ->> 'late_fee_per_day_kobo')::bigint, late_fee_per_day_kobo),
      min_days = coalesce((p_item ->> 'min_days')::integer, min_days),
      max_days = coalesce((p_item ->> 'max_days')::integer, max_days),
      rules = coalesce(p_item ->> 'rules', rules), status = v_status,
      deleted_at = case when v_status = 'removed' then coalesce(deleted_at, now()) end
    where id = p_item_id and owner_id = v_uid returning id into v_id;
    if v_id is null then raise exception 'rental item not found' using errcode = 'P0002'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.save_rental_item(uuid, jsonb) from public, anon;
grant execute on function public.save_rental_item(uuid, jsonb) to authenticated;

-- p_space: {"slug","name","space_type","description","city_id","area_id","capacity","price_per_day_kobo",
--   "cleaning_fee_kobo","caution_kobo","min_days","max_days","instant_book","rules","status"}
create function public.save_space(p_space_id uuid, p_space jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_status public.listing_status;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and deleted_at is null) then
    raise exception 'active account required' using errcode = '42501'; end if;
  if jsonb_typeof(p_space) is distinct from 'object' then raise exception 'details required' using errcode = '22023'; end if;
  v_status := coalesce(p_space ->> 'status', 'draft')::public.listing_status;
  perform app_private.assert_owner_status(v_status);
  if p_space_id is null then
    insert into public.spaces(owner_id, slug, name, space_type, description, city_id, area_id, capacity,
      price_per_day_kobo, cleaning_fee_kobo, caution_kobo, min_days, max_days, instant_book, rules, status)
    values (v_uid, p_space ->> 'slug', trim(p_space ->> 'name'), p_space ->> 'space_type',
      coalesce(p_space ->> 'description', ''), (p_space ->> 'city_id')::uuid, (p_space ->> 'area_id')::uuid,
      (p_space ->> 'capacity')::integer, (p_space ->> 'price_per_day_kobo')::bigint,
      coalesce((p_space ->> 'cleaning_fee_kobo')::bigint, 0), coalesce((p_space ->> 'caution_kobo')::bigint, 0),
      coalesce((p_space ->> 'min_days')::integer, 1), coalesce((p_space ->> 'max_days')::integer, 14),
      coalesce((p_space ->> 'instant_book')::boolean, false), coalesce(p_space ->> 'rules', ''), v_status)
    returning id into v_id;
  else
    update public.spaces set name = coalesce(trim(p_space ->> 'name'), name),
      description = coalesce(p_space ->> 'description', description),
      capacity = coalesce((p_space ->> 'capacity')::integer, capacity),
      price_per_day_kobo = coalesce((p_space ->> 'price_per_day_kobo')::bigint, price_per_day_kobo),
      cleaning_fee_kobo = coalesce((p_space ->> 'cleaning_fee_kobo')::bigint, cleaning_fee_kobo),
      caution_kobo = coalesce((p_space ->> 'caution_kobo')::bigint, caution_kobo),
      min_days = coalesce((p_space ->> 'min_days')::integer, min_days),
      max_days = coalesce((p_space ->> 'max_days')::integer, max_days),
      instant_book = coalesce((p_space ->> 'instant_book')::boolean, instant_book),
      rules = coalesce(p_space ->> 'rules', rules), status = v_status,
      deleted_at = case when v_status = 'removed' then coalesce(deleted_at, now()) end
    where id = p_space_id and owner_id = v_uid returning id into v_id;
    if v_id is null then raise exception 'space not found' using errcode = 'P0002'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.save_space(uuid, jsonb) from public, anon;
grant execute on function public.save_space(uuid, jsonb) to authenticated;

create function app_private.flag_enabled(p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select enabled from public.feature_flags where key = p_key and city_id is null), false);
$$;
revoke all on function app_private.flag_enabled(text) from public, anon, authenticated;

-- ---------- Rental bookings ----------

create function app_private.apply_rental_transition(p_id uuid, p_to public.rental_status,
  p_actor public.trade_actor, p_reason text, p_metadata jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.rental_bookings%rowtype; v_event uuid;
begin
  select * into v_row from public.rental_bookings where id = p_id for update;
  if not found then raise exception 'rental booking not found' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.rental_transitions t where t.from_status = v_row.status
    and t.to_status = p_to and t.actor = p_actor) then
    raise exception 'invalid rental transition' using errcode = '22023'; end if;
  if p_to = 'handed_over' and not exists (select 1 from public.handover_evidence e where e.rental_booking_id = p_id
    and e.phase = 'handover' and e.uploader_id = v_row.owner_id) then
    raise exception 'add handover photos before handing over' using errcode = '22023'; end if;
  if p_to = 'active' and not exists (select 1 from public.handover_evidence e where e.rental_booking_id = p_id
    and e.phase = 'handover' and e.uploader_id = v_row.renter_id) then
    raise exception 'add your own photos of the item before confirming' using errcode = '22023'; end if;
  if p_to = 'returned' and not exists (select 1 from public.handover_evidence e where e.rental_booking_id = p_id
    and e.phase = 'return' and e.uploader_id = v_row.owner_id) then
    raise exception 'add return photos before confirming the return' using errcode = '22023'; end if;
  if p_to = 'overdue' and (upper(v_row.slot)::timestamp at time zone 'Africa/Lagos') > now() then
    raise exception 'rental is not yet due' using errcode = '22023'; end if;
  if p_to = 'completed' and p_actor = 'system' and v_row.status = 'returned'
    and v_row.returned_at > now() - interval '24 hours' then
    raise exception 'claim window not elapsed' using errcode = '22023'; end if;
  if p_to in ('disputed', 'resolved') and length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'case reason required' using errcode = '22023'; end if;

  update public.rental_bookings set status = p_to,
    pay_by = case when p_to = 'approved' then now() + interval '24 hours' else pay_by end,
    handed_over_at = case when p_to = 'handed_over' then now() else handed_over_at end,
    returned_at = case when p_to = 'returned' then now() else returned_at end,
    closed_at = case when p_to in ('declined', 'expired', 'completed', 'cancelled', 'resolved') then now() else closed_at end
  where id = p_id;
  insert into public.rental_events(rental_booking_id, from_status, to_status, actor, actor_id, reason, metadata)
  values (p_id, v_row.status, p_to, p_actor, auth.uid(), p_reason, coalesce(p_metadata, '{}'::jsonb))
  returning id into v_event;
  if p_to = 'returned' and v_row.status = 'overdue' then
    perform app_private.record_integrity_event(v_row.renter_id, 'late_rental_return', (-2)::smallint,
      'Rental ' || v_row.reference || ' returned late', 'rental_booking', p_id, null);
  end if;
  perform app_private.enqueue_service_notice(v_row.renter_id, 'rental.' || p_to::text, p_id);
  perform app_private.enqueue_service_notice(v_row.owner_id, 'rental.' || p_to::text, p_id);
  return v_event;
end;
$$;
revoke all on function app_private.apply_rental_transition(uuid, public.rental_status, public.trade_actor, text, jsonb)
from public, anon, authenticated;

create function public.create_rental_booking(p_rental_item_id uuid, p_start date, p_end date,
  p_idempotency_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_item public.rental_items%rowtype; v_days integer; v_id uuid;
  v_hash text; v_existing public.rental_bookings%rowtype; v_fee bigint;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and deleted_at is null) then
    raise exception 'active account required' using errcode = '42501'; end if;
  if not app_private.flag_enabled('rentals') then
    raise exception 'rentals are not open yet' using errcode = '0A000'; end if;
  if length(coalesce(p_idempotency_key, '')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode = '22023'; end if;
  v_hash := md5(p_rental_item_id::text || '|' || p_start::text || '|' || p_end::text);
  select * into v_existing from public.rental_bookings where renter_id = v_uid and idempotency_key = p_idempotency_key;
  if found then
    if v_existing.input_hash <> v_hash then
      raise exception 'idempotency key reused with different input' using errcode = '22023'; end if;
    return v_existing.id;
  end if;
  select * into v_item from public.rental_items where id = p_rental_item_id and status = 'active'
    and deleted_at is null for update;
  if not found then raise exception 'rental item is not available' using errcode = 'P0002'; end if;
  if v_item.owner_id = v_uid then raise exception 'you cannot rent your own item' using errcode = '22023'; end if;
  if app_private.is_blocked(v_uid, v_item.owner_id) then
    raise exception 'you cannot rent from this owner' using errcode = '42501'; end if;
  if p_start is null or p_end is null or p_start < (now() at time zone 'Africa/Lagos')::date then
    raise exception 'choose dates from today' using errcode = '22023'; end if;
  v_days := p_end - p_start;
  if v_days not between v_item.min_days and v_item.max_days then
    raise exception 'rental must be % to % days', v_item.min_days, v_item.max_days using errcode = '22023'; end if;
  if exists (select 1 from public.rental_bookings where rental_item_id = v_item.id
    and status in ('approved', 'paid', 'handed_over', 'active', 'overdue') and slot && daterange(p_start, p_end)) then
    raise exception 'those dates are already booked' using errcode = '23P01'; end if;
  v_fee := v_days * v_item.daily_kobo;
  insert into public.rental_bookings(reference, rental_item_id, renter_id, owner_id, slot, fee_kobo, deposit_kobo,
    total_kobo, respond_by, idempotency_key, input_hash)
  values ('RN-' || to_char(now() at time zone 'Africa/Lagos', 'YYYY') || '-' ||
      lpad(nextval('public.rental_reference_seq')::text, 6, '0'),
    v_item.id, v_uid, v_item.owner_id, daterange(p_start, p_end), v_fee, v_item.deposit_kobo,
    v_fee + v_item.deposit_kobo, now() + interval '12 hours', p_idempotency_key, v_hash)
  returning id into v_id;
  insert into public.rental_events(rental_booking_id, from_status, to_status, actor, actor_id, reason)
  values (v_id, null, 'requested', 'customer', v_uid, 'Rental requested');
  perform app_private.enqueue_service_notice(v_item.owner_id, 'rental.requested', v_id);
  return v_id;
end;
$$;
revoke all on function public.create_rental_booking(uuid, date, date, text) from public, anon;
grant execute on function public.create_rental_booking(uuid, date, date, text) to authenticated;

create function public.transition_rental(p_id uuid, p_to public.rental_status, p_reason text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_row public.rental_bookings%rowtype; v_actor public.trade_actor;
begin
  select * into v_row from public.rental_bookings where id = p_id for update;
  if not found then raise exception 'rental booking not found' using errcode = 'P0002'; end if;
  if auth.uid() = v_row.renter_id then v_actor := 'customer';
  elsif auth.uid() = v_row.owner_id then v_actor := 'provider';
  else raise exception 'rental party required' using errcode = '42501'; end if;
  if p_to in ('paid', 'disputed', 'resolved', 'deposit_claim', 'expired', 'overdue')
    or v_row.status = 'deposit_claim' then
    raise exception 'use payments, the deposit claim or the Resolution Centre for this step' using errcode = '22023'; end if;
  return app_private.apply_rental_transition(p_id, p_to, v_actor, p_reason);
end;
$$;
revoke all on function public.transition_rental(uuid, public.rental_status, text) from public, anon;
grant execute on function public.transition_rental(uuid, public.rental_status, text) to authenticated;

-- ---------- Space bookings ----------

create function app_private.apply_space_transition(p_id uuid, p_to public.space_booking_status,
  p_actor public.trade_actor, p_reason text, p_metadata jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.space_bookings%rowtype; v_event uuid;
begin
  select * into v_row from public.space_bookings where id = p_id for update;
  if not found then raise exception 'space booking not found' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.space_transitions t where t.from_status = v_row.status
    and t.to_status = p_to and t.actor = p_actor) then
    raise exception 'invalid space booking transition' using errcode = '22023'; end if;
  if p_to = 'checked_in' and (lower(v_row.slot)::timestamp at time zone 'Africa/Lagos') > now() + interval '12 hours' then
    raise exception 'check-in opens 12 hours before the booking starts' using errcode = '22023'; end if;
  if p_to = 'completed' and p_actor = 'system' and v_row.status = 'checked_out'
    and v_row.checked_out_at > now() - interval '24 hours' then
    raise exception 'claim window not elapsed' using errcode = '22023'; end if;
  if p_to in ('disputed', 'resolved') and length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'case reason required' using errcode = '22023'; end if;
  update public.space_bookings set status = p_to,
    pay_by = case when p_to = 'approved' then now() + interval '24 hours' else pay_by end,
    checked_in_at = case when p_to = 'checked_in' then now() else checked_in_at end,
    checked_out_at = case when p_to = 'checked_out' then now() else checked_out_at end,
    closed_at = case when p_to in ('declined', 'expired', 'completed', 'cancelled', 'resolved') then now() else closed_at end
  where id = p_id;
  insert into public.space_events(space_booking_id, from_status, to_status, actor, actor_id, reason, metadata)
  values (p_id, v_row.status, p_to, p_actor, auth.uid(), p_reason, coalesce(p_metadata, '{}'::jsonb))
  returning id into v_event;
  perform app_private.enqueue_service_notice(v_row.guest_id, 'space.' || p_to::text, p_id);
  perform app_private.enqueue_service_notice(v_row.owner_id, 'space.' || p_to::text, p_id);
  return v_event;
end;
$$;
revoke all on function app_private.apply_space_transition(uuid, public.space_booking_status, public.trade_actor, text, jsonb)
from public, anon, authenticated;

create function public.create_space_booking(p_space_id uuid, p_start date, p_end date, p_guests integer,
  p_idempotency_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_space public.spaces%rowtype; v_days integer; v_id uuid;
  v_hash text; v_existing public.space_bookings%rowtype; v_fee bigint;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and deleted_at is null) then
    raise exception 'active account required' using errcode = '42501'; end if;
  if not app_private.flag_enabled('spaces') then
    raise exception 'space bookings are not open yet' using errcode = '0A000'; end if;
  if length(coalesce(p_idempotency_key, '')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode = '22023'; end if;
  v_hash := md5(p_space_id::text || '|' || p_start::text || '|' || p_end::text || '|' || coalesce(p_guests, 0));
  select * into v_existing from public.space_bookings where guest_id = v_uid and idempotency_key = p_idempotency_key;
  if found then
    if v_existing.input_hash <> v_hash then
      raise exception 'idempotency key reused with different input' using errcode = '22023'; end if;
    return v_existing.id;
  end if;
  select * into v_space from public.spaces where id = p_space_id and status = 'active' and deleted_at is null for update;
  if not found then raise exception 'space is not available' using errcode = 'P0002'; end if;
  if v_space.owner_id = v_uid then raise exception 'you cannot book your own space' using errcode = '22023'; end if;
  if app_private.is_blocked(v_uid, v_space.owner_id) then
    raise exception 'you cannot book with this owner' using errcode = '42501'; end if;
  if p_guests is null or p_guests not between 1 and v_space.capacity then
    raise exception 'guests must be 1 to %', v_space.capacity using errcode = '22023'; end if;
  if p_start is null or p_end is null or p_start < (now() at time zone 'Africa/Lagos')::date then
    raise exception 'choose dates from today' using errcode = '22023'; end if;
  v_days := p_end - p_start;
  if v_days not between v_space.min_days and v_space.max_days then
    raise exception 'booking must be % to % days', v_space.min_days, v_space.max_days using errcode = '22023'; end if;
  if exists (select 1 from public.space_bookings where space_id = v_space.id
    and status in ('approved', 'confirmed', 'checked_in') and slot && daterange(p_start, p_end)) then
    raise exception 'those dates are already booked' using errcode = '23P01'; end if;
  v_fee := v_days * v_space.price_per_day_kobo + v_space.cleaning_fee_kobo;
  insert into public.space_bookings(reference, space_id, guest_id, owner_id, slot, guests, fee_kobo, caution_kobo,
    total_kobo, respond_by, idempotency_key, input_hash)
  values ('SP-' || to_char(now() at time zone 'Africa/Lagos', 'YYYY') || '-' ||
      lpad(nextval('public.space_reference_seq')::text, 6, '0'),
    v_space.id, v_uid, v_space.owner_id, daterange(p_start, p_end), p_guests, v_fee, v_space.caution_kobo,
    v_fee + v_space.caution_kobo, now() + interval '24 hours', p_idempotency_key, v_hash)
  returning id into v_id;
  insert into public.space_events(space_booking_id, from_status, to_status, actor, actor_id, reason)
  values (v_id, null, 'requested', 'customer', v_uid, 'Space requested');
  if v_space.instant_book then
    perform app_private.apply_space_transition(v_id, 'approved', 'system', 'Instant booking');
  else
    perform app_private.enqueue_service_notice(v_space.owner_id, 'space.requested', v_id);
  end if;
  return v_id;
end;
$$;
revoke all on function public.create_space_booking(uuid, date, date, integer, text) from public, anon;
grant execute on function public.create_space_booking(uuid, date, date, integer, text) to authenticated;

create function public.transition_space(p_id uuid, p_to public.space_booking_status, p_reason text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_row public.space_bookings%rowtype; v_actor public.trade_actor;
begin
  select * into v_row from public.space_bookings where id = p_id for update;
  if not found then raise exception 'space booking not found' using errcode = 'P0002'; end if;
  if auth.uid() = v_row.guest_id then v_actor := 'customer';
  elsif auth.uid() = v_row.owner_id then v_actor := 'provider';
  else raise exception 'booking party required' using errcode = '42501'; end if;
  if p_to in ('confirmed', 'disputed', 'resolved', 'deposit_claim', 'expired') or v_row.status = 'deposit_claim' then
    raise exception 'use payments, the deposit claim or the Resolution Centre for this step' using errcode = '22023'; end if;
  return app_private.apply_space_transition(p_id, p_to, v_actor, p_reason);
end;
$$;
revoke all on function public.transition_space(uuid, public.space_booking_status, text) from public, anon;
grant execute on function public.transition_space(uuid, public.space_booking_status, text) to authenticated;

-- ---------- Evidence and deposit claims ----------

-- p_kind: 'rental' or 'space_booking'. p_files: [{"storage_path":"{uid}/{uuid}.jpg",
--   "mime_type":"image/jpeg","size_bytes":123}], uploaded to handover-evidence first.
create function public.add_handover_evidence(p_kind public.transaction_kind, p_booking_id uuid,
  p_phase public.evidence_phase, p_files jsonb, p_note text default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_ok boolean; v_file jsonb; v_count integer := 0;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_kind = 'rental' then
    select (v_uid in (renter_id, owner_id)) and case p_phase
      when 'handover' then status in ('paid', 'handed_over') else status in ('active', 'overdue', 'returned') end
    into v_ok from public.rental_bookings where id = p_booking_id for update;
  elsif p_kind = 'space_booking' then
    select (v_uid in (guest_id, owner_id)) and case p_phase
      when 'handover' then status in ('confirmed', 'checked_in') else status in ('checked_in', 'checked_out') end
    into v_ok from public.space_bookings where id = p_booking_id for update;
  else raise exception 'handover evidence is for rentals and spaces' using errcode = '22023'; end if;
  if v_ok is null then raise exception 'booking not found' using errcode = 'P0002'; end if;
  if not v_ok then raise exception 'booking party at the right stage required' using errcode = '42501'; end if;
  if jsonb_typeof(p_files) is distinct from 'array' or jsonb_array_length(p_files) not between 1 and 10 then
    raise exception 'between 1 and 10 files required' using errcode = '22023'; end if;
  for v_file in select * from jsonb_array_elements(p_files) loop
    perform app_private.assert_owned_object('handover-evidence', v_file ->> 'storage_path', v_uid);
    insert into public.handover_evidence(rental_booking_id, space_booking_id, phase, uploader_id, storage_path,
      mime_type, size_bytes, note)
    values (case when p_kind = 'rental' then p_booking_id end, case when p_kind = 'space_booking' then p_booking_id end,
      p_phase, v_uid, v_file ->> 'storage_path', v_file ->> 'mime_type', (v_file ->> 'size_bytes')::bigint,
      nullif(trim(coalesce(p_note, '')), ''));
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.add_handover_evidence(public.transaction_kind, uuid, public.evidence_phase, jsonb, text) from public, anon;
grant execute on function public.add_handover_evidence(public.transaction_kind, uuid, public.evidence_phase, jsonb, text) to authenticated;

-- The owner itemises damage or loss within 24 hours of the return. p_lines:
-- [{"label":"Cracked lens hood","amount_kobo":500000}]. The total cannot exceed the deposit.
create function public.submit_deposit_claim(p_kind public.transaction_kind, p_booking_id uuid,
  p_lines jsonb, p_note text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_owner uuid; v_customer uuid; v_deposit bigint; v_status text;
  v_ended timestamptz; v_total bigint := 0; v_line jsonb; v_id uuid; v_i integer := 0;
begin
  if p_kind = 'rental' then
    select owner_id, renter_id, deposit_kobo, status::text, returned_at into v_owner, v_customer, v_deposit, v_status, v_ended
    from public.rental_bookings where id = p_booking_id for update;
  elsif p_kind = 'space_booking' then
    select owner_id, guest_id, caution_kobo, status::text, checked_out_at into v_owner, v_customer, v_deposit, v_status, v_ended
    from public.space_bookings where id = p_booking_id for update;
  else raise exception 'deposit claims are for rentals and spaces' using errcode = '22023'; end if;
  if v_owner is null then raise exception 'booking not found' using errcode = 'P0002'; end if;
  if v_uid is distinct from v_owner then raise exception 'only the owner can claim' using errcode = '42501'; end if;
  if v_status not in ('returned', 'checked_out') or v_ended < now() - interval '24 hours' then
    raise exception 'claims are made within 24 hours of the return' using errcode = '22023'; end if;
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) not between 1 and 20 then
    raise exception 'between 1 and 20 claim lines required' using errcode = '22023'; end if;
  select coalesce(sum((l ->> 'amount_kobo')::bigint), 0) into v_total from jsonb_array_elements(p_lines) l;
  if v_total <= 0 or v_total > v_deposit then
    raise exception 'claim must be more than zero and no more than the deposit' using errcode = '22023'; end if;
  insert into public.deposit_claims(rental_booking_id, space_booking_id, owner_id, customer_id, claimed_kobo, note, respond_by)
  values (case when p_kind = 'rental' then p_booking_id end, case when p_kind = 'space_booking' then p_booking_id end,
    v_owner, v_customer, v_total, trim(coalesce(p_note, '')), now() + interval '72 hours')
  returning id into v_id;
  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_i := v_i + 1;
    insert into public.deposit_claim_lines(claim_id, label, amount_kobo, sort_order)
    values (v_id, trim(v_line ->> 'label'), (v_line ->> 'amount_kobo')::bigint, v_i);
  end loop;
  if p_kind = 'rental' then
    perform app_private.apply_rental_transition(p_booking_id, 'deposit_claim', 'provider', 'Deposit claim filed',
      jsonb_build_object('claim_id', v_id));
  else
    perform app_private.apply_space_transition(p_booking_id, 'deposit_claim', 'provider', 'Caution claim filed',
      jsonb_build_object('claim_id', v_id));
  end if;
  return v_id;
end;
$$;
revoke all on function public.submit_deposit_claim(public.transaction_kind, uuid, jsonb, text) from public, anon;
grant execute on function public.submit_deposit_claim(public.transaction_kind, uuid, jsonb, text) to authenticated;

-- The customer accepts the claim. To contest it they open a case (deposit_disagreement).
create function public.accept_deposit_claim(p_claim_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_claim public.deposit_claims%rowtype;
begin
  select * into v_claim from public.deposit_claims where id = p_claim_id for update;
  if not found then raise exception 'claim not found' using errcode = 'P0002'; end if;
  if auth.uid() is distinct from v_claim.customer_id then
    raise exception 'only the customer can accept' using errcode = '42501'; end if;
  if v_claim.status <> 'submitted' then raise exception 'claim already settled' using errcode = '22023'; end if;
  update public.deposit_claims set status = 'accepted', decided_at = now() where id = p_claim_id;
  if v_claim.rental_booking_id is not null then
    perform app_private.apply_rental_transition(v_claim.rental_booking_id, 'completed', 'customer', 'Deposit claim accepted');
  else
    perform app_private.apply_space_transition(v_claim.space_booking_id, 'completed', 'customer', 'Caution claim accepted');
  end if;
  return p_claim_id;
end;
$$;
revoke all on function public.accept_deposit_claim(uuid) from public, anon;
grant execute on function public.accept_deposit_claim(uuid) to authenticated;

-- Cron: deadlines for rentals and spaces.
create function public.advance_rentals_spaces() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_row record; v_count integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  for v_row in select id, status from public.rental_bookings where
    (status = 'requested' and respond_by <= now()) or (status = 'approved' and pay_by <= now())
    limit 200 for update skip locked loop
    perform app_private.apply_rental_transition(v_row.id, 'expired', 'system',
      case when v_row.status = 'requested' then 'Owner did not answer in 12 hours' else 'Not paid in 24 hours' end);
    v_count := v_count + 1;
  end loop;
  for v_row in select id from public.rental_bookings where status = 'active'
    and (upper(slot)::timestamp at time zone 'Africa/Lagos') <= now() limit 200 for update skip locked loop
    perform app_private.apply_rental_transition(v_row.id, 'overdue', 'system', 'Return date passed');
    v_count := v_count + 1;
  end loop;
  for v_row in select id from public.rental_bookings where status = 'returned'
    and returned_at <= now() - interval '24 hours' limit 200 for update skip locked loop
    perform app_private.apply_rental_transition(v_row.id, 'completed', 'system', 'No deposit claim in 24 hours');
    v_count := v_count + 1;
  end loop;
  for v_row in select id, status from public.space_bookings where
    (status = 'requested' and respond_by <= now()) or (status = 'approved' and pay_by <= now())
    limit 200 for update skip locked loop
    perform app_private.apply_space_transition(v_row.id, 'expired', 'system',
      case when v_row.status = 'requested' then 'Owner did not answer in 24 hours' else 'Not paid in 24 hours' end);
    v_count := v_count + 1;
  end loop;
  for v_row in select id from public.space_bookings where status = 'checked_out'
    and checked_out_at <= now() - interval '24 hours' limit 200 for update skip locked loop
    perform app_private.apply_space_transition(v_row.id, 'completed', 'system', 'No caution claim in 24 hours');
    v_count := v_count + 1;
  end loop;
  for v_row in select id, rental_booking_id, space_booking_id from public.deposit_claims
    where status = 'submitted' and respond_by <= now() limit 200 for update skip locked loop
    update public.deposit_claims set status = 'auto_accepted', decided_at = now() where id = v_row.id;
    if v_row.rental_booking_id is not null then
      perform app_private.apply_rental_transition(v_row.rental_booking_id, 'completed', 'system',
        'Claim not contested in 72 hours');
    else
      perform app_private.apply_space_transition(v_row.space_booking_id, 'completed', 'system',
        'Claim not contested in 72 hours');
    end if;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.advance_rentals_spaces() from public, anon, authenticated;
grant execute on function public.advance_rentals_spaces() to service_role;
select cron.schedule('proximart-advance-rentals-spaces', '*/10 * * * *', 'select public.advance_rentals_spaces()');
