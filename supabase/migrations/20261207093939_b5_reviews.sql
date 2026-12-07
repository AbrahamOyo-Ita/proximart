-- B5: reviews come only from completed transactions. Customers review providers
-- publicly; providers rate customers privately (an internal trust signal, PRD 15.2).
-- No client can write the table: submit, edit, respond and report are functions.

create type public.review_direction as enum ('customer_to_provider', 'provider_to_customer');
create type public.review_status as enum ('published', 'hidden');
create type public.review_report_reason as enum
  ('fake', 'abusive', 'personal_information', 'hate_speech', 'unrelated', 'fraudulent');
create type public.review_report_status as enum ('open', 'kept', 'removed');

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete restrict,
  subject_user_id uuid not null references public.profiles(id) on delete restrict,
  direction public.review_direction not null,
  transaction_kind public.transaction_kind not null,
  booking_id uuid references public.bookings(id) on delete restrict,
  transaction_id uuid generated always as (coalesce(booking_id)) stored,
  professional_id uuid references public.professional_profiles(id) on delete restrict,
  rating_overall smallint not null check (rating_overall between 1 and 5),
  rating_quality smallint check (rating_quality between 1 and 5),
  rating_communication smallint check (rating_communication between 1 and 5),
  rating_punctuality smallint check (rating_punctuality between 1 and 5),
  rating_value smallint check (rating_value between 1 and 5),
  body text not null default '' check (length(body) <= 1000),
  photos text[] not null default '{}' check (cardinality(photos) <= 4),
  would_use_again boolean,
  edit_count smallint not null default 0 check (edit_count between 0 and 1),
  edited_at timestamptz,
  status public.review_status not null default 'published',
  hidden_reason text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_typed_link check (transaction_kind = 'booking' and num_nonnulls(booking_id) = 1),
  constraint reviews_distinct_parties check (author_id <> subject_user_id),
  constraint reviews_public_ratings check (direction <> 'customer_to_provider' or (
    professional_id is not null and rating_quality is not null and rating_communication is not null
    and rating_punctuality is not null and rating_value is not null)),
  constraint reviews_hidden_reason check ((status = 'hidden') = (hidden_reason is not null)),
  unique (author_id, transaction_kind, transaction_id)
);
create index reviews_subject on public.reviews(subject_user_id, status, created_at desc);
create index reviews_professional_public on public.reviews(professional_id, created_at desc)
  where direction = 'customer_to_provider' and status = 'published' and deleted_at is null;
create index reviews_booking on public.reviews(booking_id);
create trigger reviews_updated_at before update on public.reviews
for each row execute function public.set_updated_at();
alter table public.reviews enable row level security;
create policy reviews_public_read on public.reviews for select to anon
using (direction = 'customer_to_provider' and status = 'published' and deleted_at is null);
create policy reviews_authenticated_read on public.reviews for select to authenticated
using ((direction = 'customer_to_provider' and status = 'published' and deleted_at is null)
  or author_id = (select auth.uid()));
create policy reviews_staff_read on public.reviews for select to authenticated
using (app_private.has_staff_role('moderator') or app_private.has_staff_role('resolution')
  or app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin'));
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;

create table public.review_responses (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null unique references public.reviews(id) on delete restrict,
  responder_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index review_responses_responder on public.review_responses(responder_id);
create trigger review_responses_updated_at before update on public.review_responses
for each row execute function public.set_updated_at();
alter table public.review_responses enable row level security;
create policy review_responses_public_read on public.review_responses for select to anon, authenticated
using (exists (select 1 from public.reviews r where r.id = review_id
  and r.direction = 'customer_to_provider' and r.status = 'published' and r.deleted_at is null));
revoke all on public.review_responses from anon, authenticated;
grant select on public.review_responses to anon, authenticated;

create table public.review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete restrict,
  reporter_id uuid not null references public.profiles(id) on delete restrict,
  reason public.review_report_reason not null,
  details text check (details is null or length(details) <= 1000),
  status public.review_report_status not null default 'open',
  decided_by uuid references public.profiles(id) on delete restrict,
  decided_at timestamptz,
  decision_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (review_id, reporter_id)
);
create index review_reports_queue on public.review_reports(status, created_at);
create index review_reports_reporter on public.review_reports(reporter_id);
create index review_reports_decided_by on public.review_reports(decided_by);
create trigger review_reports_updated_at before update on public.review_reports
for each row execute function public.set_updated_at();
alter table public.review_reports enable row level security;
create policy review_reports_reporter_read on public.review_reports for select to authenticated
using (reporter_id = (select auth.uid()));
create policy review_reports_moderator_read on public.review_reports for select to authenticated
using (app_private.has_staff_role('moderator') or app_private.has_staff_role('admin')
  or app_private.has_staff_role('super_admin'));
revoke all on public.review_reports from anon, authenticated;
grant select on public.review_reports to authenticated;

-- Review photos live in the public listing-images bucket under the author's prefix.
create function app_private.assert_review_photos(p_photos text[], p_author uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare v_path text;
begin
  if cardinality(coalesce(p_photos, '{}')) > 4 then
    raise exception 'up to 4 photos allowed' using errcode = '22023'; end if;
  foreach v_path in array coalesce(p_photos, '{}') loop
    perform app_private.assert_owned_object('listing-images', v_path, p_author);
  end loop;
end;
$$;
revoke all on function app_private.assert_review_photos(text[], uuid) from public, anon, authenticated;

-- p_ratings: {"overall":5,"quality":5,"communication":4,"punctuality":5,"value":4}
create function public.submit_review(p_transaction_kind public.transaction_kind,
  p_transaction_id uuid, p_ratings jsonb, p_body text default '', p_photos text[] default '{}',
  p_would_use_again boolean default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_booking public.bookings%rowtype; v_owner uuid;
  v_direction public.review_direction; v_subject uuid; v_id uuid; v_overall smallint;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_transaction_kind <> 'booking' then
    raise exception 'reviews for % are not available yet', p_transaction_kind using errcode = '0A000'; end if;
  select * into v_booking from public.bookings where id = p_transaction_id and deleted_at is null for update;
  if not found then raise exception 'transaction not found' using errcode = 'P0002'; end if;
  select owner_id into v_owner from public.professional_profiles where id = v_booking.professional_id;
  if v_uid = v_booking.customer_id then
    v_direction := 'customer_to_provider'; v_subject := v_owner;
  elsif v_uid = v_owner then
    v_direction := 'provider_to_customer'; v_subject := v_booking.customer_id;
  else raise exception 'only the two parties can review' using errcode = '42501'; end if;
  if v_booking.status not in ('customer_confirmed', 'reviewed') or v_booking.closed_at is null then
    raise exception 'reviews open once the booking is confirmed complete' using errcode = '22023'; end if;
  if v_booking.closed_at < now() - interval '14 days' then
    raise exception 'the 14-day review window has closed' using errcode = '22023'; end if;
  if exists (select 1 from public.reviews where author_id = v_uid and transaction_kind = 'booking'
    and booking_id = v_booking.id) then
    raise exception 'you have already reviewed this booking' using errcode = '23505'; end if;
  if jsonb_typeof(p_ratings) is distinct from 'object' then
    raise exception 'ratings required' using errcode = '22023'; end if;
  v_overall := (p_ratings ->> 'overall')::smallint;
  perform app_private.assert_review_photos(p_photos, v_uid);
  insert into public.reviews(author_id, subject_user_id, direction, transaction_kind, booking_id,
    professional_id, rating_overall, rating_quality, rating_communication, rating_punctuality,
    rating_value, body, photos, would_use_again)
  values (v_uid, v_subject, v_direction, 'booking', v_booking.id,
    case when v_direction = 'customer_to_provider' then v_booking.professional_id end,
    v_overall, (p_ratings ->> 'quality')::smallint, (p_ratings ->> 'communication')::smallint,
    (p_ratings ->> 'punctuality')::smallint, (p_ratings ->> 'value')::smallint,
    trim(coalesce(p_body, '')), coalesce(p_photos, '{}'), p_would_use_again)
  returning id into v_id;
  if v_direction = 'customer_to_provider' then
    if v_overall >= 4 or v_overall <= 2 then
      perform app_private.record_integrity_event(v_subject,
        case when v_overall >= 4 then 'positive_review'::public.integrity_event_type
          else 'negative_review'::public.integrity_event_type end,
        0::smallint, 'Verified booking review: ' || v_overall || ' stars', 'review', v_id, null);
    end if;
    if v_booking.status = 'customer_confirmed' then
      perform app_private.apply_booking_transition(v_booking.id, 'reviewed', 'system',
        'Customer review submitted', jsonb_build_object('review_id', v_id));
    end if;
  end if;
  perform app_private.enqueue_service_notice(v_subject, 'review.received', v_id);
  return v_id;
end;
$$;
revoke all on function public.submit_review(public.transaction_kind, uuid, jsonb, text, text[], boolean) from public, anon;
grant execute on function public.submit_review(public.transaction_kind, uuid, jsonb, text, text[], boolean) to authenticated;

-- The author may edit once within 48 hours. Nobody else can change a review's content.
create function public.edit_review(p_review_id uuid, p_ratings jsonb, p_body text,
  p_photos text[] default '{}', p_would_use_again boolean default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.reviews%rowtype;
begin
  select * into v_row from public.reviews where id = p_review_id for update;
  if not found then raise exception 'review not found' using errcode = 'P0002'; end if;
  if auth.uid() is null or v_row.author_id <> auth.uid() then
    raise exception 'only the author can edit a review' using errcode = '42501'; end if;
  if v_row.edit_count >= 1 or v_row.created_at < now() - interval '48 hours' then
    raise exception 'a review can be edited once within 48 hours' using errcode = '22023'; end if;
  if v_row.status <> 'published' or v_row.deleted_at is not null then
    raise exception 'this review can no longer be edited' using errcode = '22023'; end if;
  perform app_private.assert_review_photos(p_photos, v_row.author_id);
  update public.reviews set rating_overall = (p_ratings ->> 'overall')::smallint,
    rating_quality = (p_ratings ->> 'quality')::smallint,
    rating_communication = (p_ratings ->> 'communication')::smallint,
    rating_punctuality = (p_ratings ->> 'punctuality')::smallint,
    rating_value = (p_ratings ->> 'value')::smallint,
    body = trim(coalesce(p_body, '')), photos = coalesce(p_photos, '{}'),
    would_use_again = p_would_use_again, edit_count = edit_count + 1, edited_at = now()
  where id = p_review_id;
  return p_review_id;
end;
$$;
revoke all on function public.edit_review(uuid, jsonb, text, text[], boolean) from public, anon;
grant execute on function public.edit_review(uuid, jsonb, text, text[], boolean) to authenticated;

-- One public response, by the reviewed party.
create function public.respond_to_review(p_review_id uuid, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.reviews%rowtype; v_id uuid;
begin
  select * into v_row from public.reviews where id = p_review_id for update;
  if not found then raise exception 'review not found' using errcode = 'P0002'; end if;
  if auth.uid() is null or v_row.subject_user_id <> auth.uid() or v_row.direction <> 'customer_to_provider' then
    raise exception 'only the reviewed provider can respond' using errcode = '42501'; end if;
  if v_row.status <> 'published' or v_row.deleted_at is not null then
    raise exception 'review is not public' using errcode = '22023'; end if;
  if exists (select 1 from public.review_responses where review_id = p_review_id) then
    raise exception 'you have already responded to this review' using errcode = '23505'; end if;
  insert into public.review_responses(review_id, responder_id, body)
  values (p_review_id, auth.uid(), trim(p_body)) returning id into v_id;
  perform app_private.enqueue_service_notice(v_row.author_id, 'review.response', p_review_id);
  return v_id;
end;
$$;
revoke all on function public.respond_to_review(uuid, text) from public, anon;
grant execute on function public.respond_to_review(uuid, text) to authenticated;

create function public.report_review(p_review_id uuid, p_reason public.review_report_reason,
  p_details text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.reviews%rowtype; v_id uuid;
begin
  select * into v_row from public.reviews where id = p_review_id;
  if not found or v_row.direction <> 'customer_to_provider' or v_row.status <> 'published'
    or v_row.deleted_at is not null then
    raise exception 'review not found' using errcode = 'P0002'; end if;
  if auth.uid() is null or auth.uid() = v_row.author_id then
    raise exception 'authors cannot report their own review' using errcode = '42501'; end if;
  insert into public.review_reports(review_id, reporter_id, reason, details)
  values (p_review_id, auth.uid(), p_reason, nullif(trim(coalesce(p_details, '')), ''))
  on conflict (review_id, reporter_id) do nothing returning id into v_id;
  if v_id is null then
    select id into v_id from public.review_reports where review_id = p_review_id and reporter_id = auth.uid();
  end if;
  return v_id;
end;
$$;
revoke all on function public.report_review(uuid, public.review_report_reason, text) from public, anon;
grant execute on function public.report_review(uuid, public.review_report_reason, text) to authenticated;

-- Moderator decision. Removal hides the review (it stays for audit). A confirmed fake
-- review also records an integrity event against the provider it was written about.
create function public.decide_review_report(p_report_id uuid, p_decision public.review_report_status,
  p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_report public.review_reports%rowtype; v_review public.reviews%rowtype;
begin
  if auth.uid() is null or not (app_private.has_staff_role('moderator')
    or app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')) then
    raise exception 'moderator required' using errcode = '42501'; end if;
  if p_decision not in ('kept', 'removed') then
    raise exception 'decision must be kept or removed' using errcode = '22023'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'decision reason required' using errcode = '22023'; end if;
  select * into v_report from public.review_reports where id = p_report_id for update;
  if not found or v_report.status <> 'open' then
    raise exception 'open report not found' using errcode = 'P0002'; end if;
  select * into v_review from public.reviews where id = v_report.review_id for update;
  update public.review_reports set status = p_decision, decided_by = auth.uid(), decided_at = now(),
    decision_reason = p_reason
  where review_id = v_report.review_id and status = 'open';
  if p_decision = 'removed' and v_review.status = 'published' then
    update public.reviews set status = 'hidden', hidden_reason = p_reason where id = v_review.id;
    if v_report.reason = 'fake' then
      perform app_private.record_integrity_event(v_review.subject_user_id, 'fake_review_confirmed',
        (-5)::smallint, 'Confirmed fake review removed by moderation', 'review', v_review.id, auth.uid());
    end if;
  end if;
  perform public.log_audit('review_report.decide', 'reviews', v_review.id, to_jsonb(v_review),
    (select to_jsonb(r) from public.reviews r where r.id = v_review.id), p_reason);
  return p_report_id;
end;
$$;
revoke all on function public.decide_review_report(uuid, public.review_report_status, text) from public, anon;
grant execute on function public.decide_review_report(uuid, public.review_report_status, text) to authenticated;
