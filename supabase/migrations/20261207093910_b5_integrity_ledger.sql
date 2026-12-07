-- B5: append-only Integrity Score ledger and the computed score table.
-- The scorer, its triggers and the nightly job land in b5_integrity_recompute.

create function app_private.reject_append_only_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception '% is append-only', tg_table_name using errcode = '55000';
end;
$$;
revoke all on function app_private.reject_append_only_change() from public, anon, authenticated;

create type public.integrity_event_type as enum (
  'phone_verified', 'identity_verified', 'business_verified', 'category_verified',
  'field_verified', 'job_completed', 'positive_review', 'negative_review', 'no_show',
  'confirmed_complaint', 'provider_cancellation', 'fake_listing_confirmed',
  'fake_review_confirmed', 'appeal_successful', 'late_rental_return', 'warning',
  'score_adjustment');

-- Every score change is traceable to one of these rows. Rows are never edited.
create table public.integrity_events (
  id uuid primary key default gen_random_uuid(),
  subject_user_id uuid not null references public.profiles(id) on delete restrict,
  event_type public.integrity_event_type not null,
  points smallint not null default 0 check (points between -20 and 20),
  reason text not null check (length(trim(reason)) between 10 and 500),
  related_entity_type text not null check (related_entity_type ~ '^[a-z][a-z_]{2,39}$'),
  related_entity_id uuid not null,
  created_by uuid references public.profiles(id) on delete restrict,
  score_version smallint not null default 1 check (score_version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subject_user_id, event_type, related_entity_type, related_entity_id)
);
create index integrity_events_subject_time on public.integrity_events(subject_user_id, created_at desc);
create index integrity_events_created_by on public.integrity_events(created_by);
create trigger integrity_events_updated_at before update on public.integrity_events
for each row execute function public.set_updated_at();
create trigger integrity_events_append_only before update or delete on public.integrity_events
for each row execute function app_private.reject_append_only_change();
alter table public.integrity_events enable row level security;
create policy integrity_events_subject_read on public.integrity_events for select to authenticated
using (subject_user_id = (select auth.uid()));
create policy integrity_events_staff_read on public.integrity_events for select to authenticated
using (app_private.has_staff_role('resolution') or app_private.has_staff_role('admin')
  or app_private.has_staff_role('super_admin'));
revoke all on public.integrity_events from anon, authenticated;
grant select on public.integrity_events to authenticated;

-- One computed row per provider. score is null while the provider is new (fewer than
-- three completed transactions); the UI shows "New Provider" instead of a number.
create table public.integrity_scores (
  id uuid primary key default gen_random_uuid(),
  subject_user_id uuid not null unique references public.profiles(id) on delete restrict,
  score smallint check (score between 0 and 100),
  is_new_provider boolean not null,
  completed_transactions integer not null default 0 check (completed_transactions >= 0),
  components jsonb not null default '{}'::jsonb check (jsonb_typeof(components) = 'object'),
  score_version smallint not null check (score_version > 0),
  calculated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint integrity_scores_new_provider check (is_new_provider = (score is null))
);
create index integrity_scores_rank on public.integrity_scores(score desc nulls last, subject_user_id);
create trigger integrity_scores_updated_at before update on public.integrity_scores
for each row execute function public.set_updated_at();
alter table public.integrity_scores enable row level security;
-- The factor breakdown is visible to its subject and to staff. Everyone else uses
-- public_integrity_scores, which exposes the number only.
create policy integrity_scores_subject_read on public.integrity_scores for select to authenticated
using (subject_user_id = (select auth.uid()));
create policy integrity_scores_staff_read on public.integrity_scores for select to authenticated
using (app_private.is_staff());
revoke all on public.integrity_scores from anon, authenticated;
grant select on public.integrity_scores to authenticated;

-- Fixed-column definer view: score only, and only for providers with a live profile.
create view public.public_integrity_scores with (security_barrier = true) as
select s.subject_user_id, s.score, s.is_new_provider, s.score_version, s.calculated_at
from public.integrity_scores s
where exists (select 1 from public.professional_profiles p
  where p.owner_id = s.subject_user_id and p.status = 'active' and p.deleted_at is null);
revoke all on public.public_integrity_scores from public;
grant select on public.public_integrity_scores to anon, authenticated;

-- Internal writer. Only security-definer decision functions call it; a repeated source
-- event returns the existing row instead of counting twice.
create function app_private.record_integrity_event(
  p_subject uuid, p_type public.integrity_event_type, p_points smallint, p_reason text,
  p_entity_type text, p_entity_id uuid, p_created_by uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.integrity_events(subject_user_id, event_type, points, reason,
    related_entity_type, related_entity_id, created_by)
  values (p_subject, p_type, coalesce(p_points, 0), p_reason, p_entity_type, p_entity_id, p_created_by)
  on conflict (subject_user_id, event_type, related_entity_type, related_entity_id) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.integrity_events
    where subject_user_id = p_subject and event_type = p_type
      and related_entity_type = p_entity_type and related_entity_id = p_entity_id;
  end if;
  return v_id;
end;
$$;
revoke all on function app_private.record_integrity_event(uuid, public.integrity_event_type,
  smallint, text, text, uuid, uuid) from public, anon, authenticated;
