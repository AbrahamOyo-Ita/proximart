-- B6: the remaining fake-review controls (PRD 15.3) and helpful votes.
--
-- * Device fingerprints: the sign-in Edge Function hashes stable device signals
--   (SHA-256, hex) and records them with record_device_fingerprint. Raw signals are never
--   stored. Several accounts may share one fingerprint, which is the point: a reviewer who
--   shares a device with the provider they review is flagged.
-- * Card fingerprints: Paystack's authorization.signature is stored on payments (server
--   side only). A reviewer who has paid with the same card as the provider is flagged.
-- * Flags alert staff (review_fraud_flag); they never hide a review on their own.
-- * The same-week ring check now covers every provider kind, not only professionals.
-- * reviews.helpful_count is a counter kept by a trigger on review_helpful_votes.

create table public.device_fingerprints (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.profiles(id) on delete restrict,
  fingerprint_hash text not null check (fingerprint_hash ~ '^[0-9a-f]{64}$'),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  seen_count integer not null default 1 check (seen_count >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (account_id, fingerprint_hash)
);
create index device_fingerprints_hash on public.device_fingerprints(fingerprint_hash);
create trigger device_fingerprints_updated_at before update on public.device_fingerprints
for each row execute function public.set_updated_at();
alter table public.device_fingerprints enable row level security;
create policy device_fingerprints_staff_read on public.device_fingerprints for select to authenticated
using (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin'));
revoke all on public.device_fingerprints from anon, authenticated;
grant select on public.device_fingerprints to authenticated;

create function public.record_device_fingerprint(p_account_id uuid, p_fingerprint_hash text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform app_private.require_service_role();
  insert into public.device_fingerprints(account_id, fingerprint_hash)
  values (p_account_id, lower(p_fingerprint_hash))
  on conflict (account_id, fingerprint_hash) do update set last_seen_at = now(),
    seen_count = public.device_fingerprints.seen_count + 1
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.record_device_fingerprint(uuid, text) from public, anon, authenticated;
grant execute on function public.record_device_fingerprint(uuid, text) to service_role;

create or replace function app_private.flag_review_ring() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_week timestamptz; v_count integer;
begin
  if new.direction <> 'customer_to_provider' then return null; end if;
  -- Shared device or card between reviewer and the reviewed provider.
  if exists (select 1 from public.device_fingerprints a join public.device_fingerprints b
    on b.fingerprint_hash = a.fingerprint_hash where a.account_id = new.author_id and b.account_id = new.subject_user_id) then
    perform app_private.raise_fraud_flag(new.subject_user_id, 'review_shared_device', 'high',
      'A reviewer signed in on the same device as the provider they reviewed', 'review', new.id);
  end if;
  if exists (select 1 from public.payments a join public.payments b on b.card_signature = a.card_signature
    where a.payer_id = new.author_id and b.payer_id = new.subject_user_id and a.card_signature is not null
      and a.status in ('successful', 'partially_refunded', 'refunded')
      and b.status in ('successful', 'partially_refunded', 'refunded')) then
    perform app_private.raise_fraud_flag(new.subject_user_id, 'review_shared_card', 'high',
      'A reviewer paid with the same card as the provider they reviewed', 'review', new.id);
  end if;
  if new.rating_overall <> 5 then return null; end if;
  select date_trunc('week', created_at) into v_week from public.profiles where id = new.author_id;
  select count(*) into v_count from public.reviews r join public.profiles a on a.id = r.author_id
  where r.subject_user_id = new.subject_user_id and r.direction = 'customer_to_provider'
    and r.rating_overall = 5 and r.status = 'published' and r.deleted_at is null
    and r.created_at >= now() - interval '30 days' and date_trunc('week', a.created_at) = v_week;
  if v_count >= 3 then
    perform app_private.raise_fraud_flag(new.subject_user_id, 'review_ring_same_week', 'medium',
      v_count || ' five-star reviews in 30 days from accounts created the same week',
      'profile', new.subject_user_id);
  end if;
  return null;
end;
$$;

alter table public.reviews add column helpful_count integer not null default 0 check (helpful_count >= 0);

create table public.review_helpful_votes (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete restrict,
  voter_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (review_id, voter_id)
);
create index review_helpful_votes_voter on public.review_helpful_votes(voter_id);
create trigger review_helpful_votes_updated_at before update on public.review_helpful_votes
for each row execute function public.set_updated_at();
alter table public.review_helpful_votes enable row level security;
create policy review_helpful_votes_own_read on public.review_helpful_votes for select to authenticated
using (voter_id = (select auth.uid()));
revoke all on public.review_helpful_votes from anon, authenticated;
grant select on public.review_helpful_votes to authenticated;

create function app_private.count_helpful_vote() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.reviews set helpful_count = helpful_count + 1 where id = new.review_id;
  else
    update public.reviews set helpful_count = greatest(helpful_count - 1, 0) where id = old.review_id;
  end if;
  return null;
end;
$$;
revoke all on function app_private.count_helpful_vote() from public, anon, authenticated;
create trigger review_helpful_votes_count after insert or delete on public.review_helpful_votes
for each row execute function app_private.count_helpful_vote();

-- Mark (true) or unmark (false) a public review as helpful. Returns the new count.
create function public.set_review_helpful(p_review_id uuid, p_helpful boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_review public.reviews%rowtype;
begin
  if v_uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  select * into v_review from public.reviews where id = p_review_id and direction = 'customer_to_provider'
    and status = 'published' and deleted_at is null;
  if not found then raise exception 'review not found' using errcode = 'P0002'; end if;
  if v_review.author_id = v_uid or v_review.subject_user_id = v_uid then
    raise exception 'you cannot vote on a review you wrote or received' using errcode = '42501'; end if;
  if p_helpful then
    insert into public.review_helpful_votes(review_id, voter_id) values (p_review_id, v_uid)
    on conflict (review_id, voter_id) do nothing;
  else
    delete from public.review_helpful_votes where review_id = p_review_id and voter_id = v_uid;
  end if;
  return (select helpful_count from public.reviews where id = p_review_id);
end;
$$;
revoke all on function public.set_review_helpful(uuid, boolean) from public, anon;
grant execute on function public.set_review_helpful(uuid, boolean) to authenticated;
