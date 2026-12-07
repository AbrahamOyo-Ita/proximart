-- B5: Integrity Score v1 (PRD 15.4). Recomputed from events and source rows, never
-- edited. This is also the only path that writes rating_avg, rating_count and the other
-- provider stats on professional_profiles.
--
-- Factors (max points): verification 15 (phone 3, identity 8, business 2, category 1,
-- field 1); completion 20 (completed / accepted bookings, last 180 days); review quality 20
-- (Bayesian average of overall ratings); punctuality 10; response 10 (half rate, half
-- median time); disputes 10 (starts at 10, ledger points subtract, appeals restore);
-- repeat customers 5; profile quality 5; account history 5. Providers with fewer than
-- three completed transactions get a null score and show as New Provider.
-- New provider fairness (PRD 15.7): reviews on a provider's first three completed jobs
-- count with extra weight (first_jobs_weight, default 2) in the review average, so a
-- good start shows quickly. The public rating_avg stays the plain average.

insert into public.app_config(key, value, is_public) values
('integrity_score_v1',
 '{"score_version":1,"review_prior_mean":3.5,"review_prior_weight":5,"new_provider_threshold":3,"first_jobs_count":3,"first_jobs_weight":2}'::jsonb,
 false)
on conflict (key) do nothing;

create function app_private.compute_integrity_score(p_user_id uuid) returns smallint
language plpgsql security definer set search_path = '' as $$
declare
  v_pro public.professional_profiles%rowtype; v_profile public.profiles%rowtype; v_cfg jsonb;
  v_prior_mean numeric; v_prior_weight numeric; v_threshold integer; v_version smallint;
  v_completed integer; v_accepted integer; v_completed_180 integer; v_pro_cancelled integer;
  v_review_n integer; v_review_sum numeric; v_rating_avg numeric;
  v_first_n integer; v_first_w numeric; v_weight_n numeric; v_weight_sum numeric;
  v_arrivals integer; v_punctual integer;
  v_invites integer; v_responded integer; v_median numeric;
  v_customers integer; v_repeat integer; v_ledger integer; v_recent_negative boolean;
  f_verification numeric; f_completion numeric; f_reviews numeric; f_punctuality numeric;
  f_response numeric; f_disputes numeric; f_repeat numeric; f_profile numeric; f_history numeric;
  v_score smallint; v_new boolean;
begin
  select * into v_pro from public.professional_profiles where owner_id = p_user_id and deleted_at is null;
  if not found then return null; end if;
  select * into v_profile from public.profiles where id = p_user_id;
  select value into v_cfg from public.app_config where key = 'integrity_score_v1';
  v_prior_mean := coalesce((v_cfg ->> 'review_prior_mean')::numeric, 3.5);
  v_prior_weight := coalesce((v_cfg ->> 'review_prior_weight')::numeric, 5);
  v_threshold := coalesce((v_cfg ->> 'new_provider_threshold')::integer, 3);
  v_version := coalesce((v_cfg ->> 'score_version')::smallint, 1);
  v_first_n := coalesce((v_cfg ->> 'first_jobs_count')::integer, 3);
  v_first_w := coalesce((v_cfg ->> 'first_jobs_weight')::numeric, 2);

  -- Verification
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

  -- Completion: accepted means the provider confirmed; only settled bookings count.
  select count(*) filter (where b.status in ('customer_confirmed', 'reviewed'))
  into v_completed from public.bookings b where b.professional_id = v_pro.id and b.deleted_at is null;
  select count(*), count(*) filter (where b.status in ('customer_confirmed', 'reviewed')),
    count(*) filter (where b.status = 'cancelled' and exists (select 1 from public.booking_events e
      where e.booking_id = b.id and e.to_status = 'cancelled' and e.actor_id = p_user_id))
  into v_accepted, v_completed_180, v_pro_cancelled
  from public.bookings b
  where b.professional_id = v_pro.id and b.deleted_at is null and b.created_at >= now() - interval '180 days'
    and b.status in ('customer_confirmed', 'reviewed', 'cancelled', 'no_show', 'resolved')
    and exists (select 1 from public.booking_events e where e.booking_id = b.id and e.to_status = 'confirmed');
  f_completion := case when v_accepted = 0 then 10 else 20.0 * v_completed_180 / v_accepted end;

  -- Review quality: Bayesian average so two reviews cannot outweigh fifty.
  -- Reviews on the first completed jobs carry extra weight (PRD 15.7).
  with first_jobs as (
    select b.id from public.bookings b where b.professional_id = v_pro.id and b.deleted_at is null
      and b.status in ('customer_confirmed', 'reviewed') and b.closed_at is not null
    order by b.closed_at, b.id limit v_first_n),
  weighted as (
    select r.rating_overall::numeric as rating,
      case when r.booking_id in (select id from first_jobs) then v_first_w else 1 end as w
    from public.reviews r where r.professional_id = v_pro.id and r.direction = 'customer_to_provider'
      and r.status = 'published' and r.deleted_at is null)
  select count(*), coalesce(sum(rating), 0), coalesce(sum(w), 0), coalesce(sum(w * rating), 0)
  into v_review_n, v_review_sum, v_weight_n, v_weight_sum from weighted;
  v_rating_avg := case when v_review_n = 0 then 0 else v_review_sum / v_review_n end;
  f_reviews := 20.0 * (((v_prior_weight * v_prior_mean + v_weight_sum) / (v_prior_weight + v_weight_n)) - 1) / 4;

  -- Punctuality: arrival recorded by the end of the window, on bookings the customer confirmed.
  select count(*), count(*) filter (where a.arrived_at <= upper(b.scheduled_window))
  into v_arrivals, v_punctual
  from public.bookings b
  join lateral (select min(e.created_at) as arrived_at from public.booking_events e
    where e.booking_id = b.id and e.to_status = 'arrived') a on a.arrived_at is not null
  where b.professional_id = v_pro.id and b.status in ('customer_confirmed', 'reviewed');
  f_punctuality := case when v_arrivals = 0 then 5 else 10.0 * v_punctual / v_arrivals end;

  -- Response: share of leads answered, and median minutes to the quote.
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
  f_response := case when v_invites = 0 then 5 else
    5.0 * v_responded / v_invites +
    case when v_median is null then 0 when v_median <= 60 then 5 when v_median <= 240 then 2.5
      when v_median <= 1440 then 1.25 else 0 end end;

  -- Disputes: 10 less confirmed problems, plus appeals won.
  select coalesce(sum(e.points), 0) into v_ledger from public.integrity_events e
  where e.subject_user_id = p_user_id and e.event_type in ('confirmed_complaint', 'no_show',
    'provider_cancellation', 'fake_listing_confirmed', 'fake_review_confirmed', 'appeal_successful',
    'late_rental_return', 'warning', 'score_adjustment');
  f_disputes := greatest(0, least(10, 10 + v_ledger));

  -- Repeat customers
  select count(*), count(*) filter (where n >= 2) into v_customers, v_repeat
  from (select b.customer_id, count(*) as n from public.bookings b where b.professional_id = v_pro.id
    and b.status in ('customer_confirmed', 'reviewed') group by b.customer_id) c;
  f_repeat := case when v_customers = 0 then 0 else 5.0 * v_repeat / v_customers end;

  -- Profile quality: one point each.
  f_profile :=
    case when v_profile.avatar_path is not null then 1 else 0 end +
    case when length(v_pro.bio) >= 50 then 1 else 0 end +
    case when exists (select 1 from public.professional_services s where s.professional_id = v_pro.id
      and s.is_active and s.deleted_at is null) then 1 else 0 end +
    case when exists (select 1 from public.portfolio_items p where p.professional_id = v_pro.id
      and p.deleted_at is null) then 1 else 0 end +
    case when exists (select 1 from public.availability_rules a where a.professional_id = v_pro.id
      and a.deleted_at is null) then 1 else 0 end;

  -- Account history: age up to one year, and a clean last year.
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

  -- Ranking needs a number: new providers rank on a neutral 50 (PRD 15.7).
  update public.professional_profiles set
    rating_avg = round(v_rating_avg, 2), rating_count = v_review_n, completed_jobs = v_completed,
    response_rate = case when v_invites = 0 then 0 else round(100.0 * v_responded / v_invites, 2) end,
    median_response_minutes = round(v_median)::integer,
    repeat_customer_rate = case when v_customers = 0 then 0 else round(100.0 * v_repeat / v_customers, 2) end,
    cancellation_rate = case when v_accepted = 0 then 0 else round(100.0 * v_pro_cancelled / v_accepted, 2) end,
    integrity_score = coalesce(v_score, 50)
  where id = v_pro.id;
  return v_score;
end;
$$;
revoke all on function app_private.compute_integrity_score(uuid) from public, anon, authenticated;

-- The subject, an admin or the service role may ask for a fresh computation.
create function public.recompute_integrity_score(p_user_id uuid) returns smallint
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' and auth.uid() is distinct from p_user_id
    and not (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')) then
    raise exception 'not allowed to recompute this score' using errcode = '42501'; end if;
  return app_private.compute_integrity_score(p_user_id);
end;
$$;
revoke all on function public.recompute_integrity_score(uuid) from public, anon;
grant execute on function public.recompute_integrity_score(uuid) to authenticated, service_role;

create function public.recompute_all_integrity_scores() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_count integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  for v_owner in select owner_id from public.professional_profiles where deleted_at is null loop
    perform app_private.compute_integrity_score(v_owner);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.recompute_all_integrity_scores() from public, anon, authenticated;
grant execute on function public.recompute_all_integrity_scores() to service_role;
select cron.schedule('proximart-recompute-integrity', '30 1 * * *',
  'select public.recompute_all_integrity_scores()');

-- Immediate recomputation after key events.
create function app_private.integrity_after_event() returns trigger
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
  elsif tg_table_name = 'verification_cases' then
    perform app_private.compute_integrity_score(new.user_id);
  end if;
  return null;
end;
$$;
revoke all on function app_private.integrity_after_event() from public, anon, authenticated;

create trigger integrity_events_recompute after insert on public.integrity_events
for each row execute function app_private.integrity_after_event();
create trigger reviews_recompute after insert or update of status, rating_overall, deleted_at on public.reviews
for each row execute function app_private.integrity_after_event();
create trigger bookings_recompute after update of status on public.bookings
for each row when (old.status is distinct from new.status and new.status in
  ('confirmed', 'arrived', 'customer_confirmed', 'reviewed', 'cancelled', 'no_show', 'resolved'))
execute function app_private.integrity_after_event();
create trigger verification_cases_recompute after update of status on public.verification_cases
for each row when (old.status is distinct from new.status and new.status = 'approved')
execute function app_private.integrity_after_event();

-- Seed scores for providers that already exist.
select app_private.compute_integrity_score(owner_id) from public.professional_profiles where deleted_at is null;
