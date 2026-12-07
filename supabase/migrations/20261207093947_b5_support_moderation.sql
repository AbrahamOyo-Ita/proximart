-- B5: support tickets, the public help centre, content moderation and fraud signals.
-- Flags feed a human review queue; nothing here bans an account automatically.

create type public.support_category as enum ('account', 'payment', 'proximart_pay', 'booking',
  'product_or_order', 'rental', 'space', 'verification', 'subscription', 'safety', 'technical', 'other');
create type public.support_status as enum
  ('open', 'waiting_for_user', 'waiting_for_support', 'resolved', 'closed');
create type public.support_priority as enum ('urgent', 'high', 'normal');
create type public.moderation_subject as enum
  ('user', 'professional', 'product', 'store', 'rental', 'space', 'message', 'review', 'place', 'image');
create type public.moderation_reason as enum ('fraud', 'fake_account', 'stolen_item', 'counterfeit_item',
  'harassment', 'hate_speech', 'sexual_content', 'spam', 'prohibited_item', 'misleading_information',
  'privacy_violation', 'intellectual_property');
create type public.moderation_report_status as enum ('open', 'actioned', 'dismissed', 'escalated');
create type public.moderation_action_type as enum
  ('approve', 'remove', 'request_edit', 'warn_user', 'temporary_suspend', 'escalate', 'dismiss');
create type public.fraud_flag_severity as enum ('low', 'medium', 'high');
create type public.fraud_flag_status as enum ('open', 'reviewing', 'confirmed', 'dismissed');

create function app_private.is_support_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.has_staff_role('support') or app_private.has_staff_role('admin')
    or app_private.has_staff_role('super_admin');
$$;
create function app_private.is_moderation_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.has_staff_role('moderator') or app_private.has_staff_role('admin')
    or app_private.has_staff_role('super_admin');
$$;
revoke all on function app_private.is_support_staff(), app_private.is_moderation_staff() from public, anon;
grant execute on function app_private.is_support_staff(), app_private.is_moderation_staff() to authenticated;

create sequence public.support_reference_seq;
revoke all on sequence public.support_reference_seq from public, anon, authenticated;

create table public.support_cases (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^SC-[0-9]{4}-[0-9]{6,}$'),
  requester_id uuid not null references public.profiles(id) on delete restrict,
  subject text not null check (length(trim(subject)) between 5 and 140),
  category public.support_category not null,
  priority public.support_priority not null,
  status public.support_status not null default 'open',
  assigned_to uuid references public.profiles(id) on delete restrict,
  sla_due_at timestamptz not null,
  closed_at timestamptz,
  create_idempotency_key text not null check (length(create_idempotency_key) between 8 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (requester_id, create_idempotency_key),
  constraint support_cases_closed_at check ((status = 'closed') = (closed_at is not null))
);
-- Safety first, then the nearest deadline.
create index support_cases_queue on public.support_cases(priority, sla_due_at)
  where status not in ('resolved', 'closed');
create index support_cases_requester on public.support_cases(requester_id, created_at desc);
create index support_cases_assigned on public.support_cases(assigned_to, status);
create trigger support_cases_updated_at before update on public.support_cases
for each row execute function public.set_updated_at();

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.support_cases(id) on delete restrict,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (length(trim(body)) between 1 and 4000),
  internal boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_messages_case on public.support_messages(case_id, created_at, id);
create index support_messages_author on public.support_messages(author_id);
create trigger support_messages_updated_at before update on public.support_messages
for each row execute function public.set_updated_at();
create trigger support_messages_append_only before update or delete on public.support_messages
for each row execute function app_private.reject_append_only_change();

alter table public.support_cases enable row level security;
alter table public.support_messages enable row level security;
create policy support_cases_requester_read on public.support_cases for select to authenticated
using (requester_id = (select auth.uid()));
create policy support_cases_staff_read on public.support_cases for select to authenticated
using (app_private.is_support_staff());
create policy support_messages_requester_read on public.support_messages for select to authenticated
using (not internal and exists (select 1 from public.support_cases c
  where c.id = case_id and c.requester_id = (select auth.uid())));
create policy support_messages_staff_read on public.support_messages for select to authenticated
using (app_private.is_support_staff());
revoke all on public.support_cases, public.support_messages from anon, authenticated;
grant select on public.support_cases, public.support_messages to authenticated;

-- Response targets (PRD 17.5): safety 2 hours, payments and Pay 6 hours, others 24.
create function public.create_support_case(p_subject text, p_category public.support_category,
  p_body text, p_idempotency_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_priority public.support_priority;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if length(coalesce(p_idempotency_key, '')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode = '22023'; end if;
  select id into v_id from public.support_cases where requester_id = v_uid
    and create_idempotency_key = p_idempotency_key;
  if v_id is not null then return v_id; end if;
  if (select count(*) from public.support_cases where requester_id = v_uid
    and created_at > now() - interval '1 day') >= 10 then
    raise exception 'too many new tickets today' using errcode = '54000'; end if;
  v_priority := case when p_category = 'safety' then 'urgent'::public.support_priority
    when p_category in ('payment', 'proximart_pay') then 'high'::public.support_priority
    else 'normal'::public.support_priority end;
  insert into public.support_cases(reference, requester_id, subject, category, priority, sla_due_at,
    create_idempotency_key)
  values ('SC-' || to_char(now() at time zone 'Africa/Lagos', 'YYYY') || '-' ||
      lpad(nextval('public.support_reference_seq')::text, 6, '0'),
    v_uid, trim(p_subject), p_category, v_priority,
    now() + case v_priority when 'urgent' then interval '2 hours' when 'high' then interval '6 hours'
      else interval '24 hours' end,
    p_idempotency_key)
  returning id into v_id;
  insert into public.support_messages(case_id, author_id, body) values (v_id, v_uid, trim(p_body));
  return v_id;
end;
$$;
revoke all on function public.create_support_case(text, public.support_category, text, text) from public, anon;
grant execute on function public.create_support_case(text, public.support_category, text, text) to authenticated;

create function public.reply_support_case(p_case_id uuid, p_body text, p_internal boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_case public.support_cases%rowtype; v_staff boolean; v_id uuid;
begin
  select * into v_case from public.support_cases where id = p_case_id for update;
  if not found then raise exception 'ticket not found' using errcode = 'P0002'; end if;
  v_staff := app_private.is_support_staff() and v_uid <> v_case.requester_id;
  if v_uid is null or (v_uid <> v_case.requester_id and not v_staff) then
    raise exception 'ticket owner or support staff required' using errcode = '42501'; end if;
  if coalesce(p_internal, false) and not v_staff then
    raise exception 'only staff can add internal notes' using errcode = '42501'; end if;
  if v_case.status = 'closed' then
    raise exception 'this ticket is closed; open a new one' using errcode = '22023'; end if;
  insert into public.support_messages(case_id, author_id, body, internal)
  values (p_case_id, v_uid, trim(p_body), coalesce(p_internal, false)) returning id into v_id;
  if not coalesce(p_internal, false) then
    update public.support_cases set status = case when v_staff then 'waiting_for_user'::public.support_status
      else 'waiting_for_support'::public.support_status end,
      assigned_to = case when v_staff then coalesce(assigned_to, v_uid) else assigned_to end
    where id = p_case_id;
    if v_staff or v_case.assigned_to is not null then
      perform app_private.enqueue_service_notice(
        case when v_staff then v_case.requester_id else v_case.assigned_to end, 'support.reply', p_case_id);
    end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.reply_support_case(uuid, text, boolean) from public, anon;
grant execute on function public.reply_support_case(uuid, text, boolean) to authenticated;

create function public.set_support_case_status(p_case_id uuid, p_status public.support_status,
  p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_before jsonb;
begin
  if auth.uid() is null or not app_private.is_support_staff() then
    raise exception 'support staff required' using errcode = '42501'; end if;
  select to_jsonb(c) into v_before from public.support_cases c where c.id = p_case_id for update;
  if v_before is null then raise exception 'ticket not found' using errcode = 'P0002'; end if;
  update public.support_cases set status = p_status,
    closed_at = case when p_status = 'closed' then now() else null end,
    assigned_to = coalesce(assigned_to, auth.uid())
  where id = p_case_id;
  perform public.log_audit('support_case.status', 'support_cases', p_case_id, v_before,
    (select to_jsonb(c) from public.support_cases c where c.id = p_case_id), p_reason);
  return p_case_id;
end;
$$;
revoke all on function public.set_support_case_status(uuid, public.support_status, text) from public, anon;
grant execute on function public.set_support_case_status(uuid, public.support_status, text) to authenticated;

create table public.help_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,99}$'),
  title text not null check (length(trim(title)) between 5 and 160),
  body text not null check (length(body) between 1 and 40000),
  category public.support_category not null,
  is_published boolean not null default false,
  published_at timestamptz,
  updated_by uuid references public.profiles(id) on delete restrict,
  search_vector tsvector generated always as
    (to_tsvector('english'::regconfig, coalesce(title, '') || ' ' || coalesce(body, ''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint help_articles_published_at check (not is_published or published_at is not null)
);
create index help_articles_published on public.help_articles(category, title) where is_published;
create index help_articles_title_trgm on public.help_articles using gin (title extensions.gin_trgm_ops);
create index help_articles_search on public.help_articles using gin (search_vector);
create index help_articles_updated_by on public.help_articles(updated_by);
create trigger help_articles_updated_at before update on public.help_articles
for each row execute function public.set_updated_at();
alter table public.help_articles enable row level security;
create policy help_articles_public_read on public.help_articles for select to anon, authenticated
using (is_published);
create policy help_articles_staff_read on public.help_articles for select to authenticated
using (app_private.is_support_staff());
revoke all on public.help_articles from anon, authenticated;
grant select on public.help_articles to anon, authenticated;

create function public.save_help_article(p_slug text, p_title text, p_body text,
  p_category public.support_category, p_is_published boolean, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_before jsonb; v_id uuid;
begin
  if auth.uid() is null or not app_private.is_support_staff() then
    raise exception 'support staff required' using errcode = '42501'; end if;
  select to_jsonb(a), a.id into v_before, v_id from public.help_articles a where a.slug = p_slug for update;
  if v_id is null then
    insert into public.help_articles(slug, title, body, category, is_published, published_at, updated_by)
    values (p_slug, p_title, p_body, p_category, p_is_published,
      case when p_is_published then now() end, auth.uid()) returning id into v_id;
  else
    update public.help_articles set title = p_title, body = p_body, category = p_category,
      is_published = p_is_published,
      published_at = case when p_is_published then coalesce(published_at, now()) end,
      updated_by = auth.uid()
    where id = v_id;
  end if;
  perform public.log_audit('help_article.save', 'help_articles', v_id, v_before,
    (select to_jsonb(a) - 'search_vector' from public.help_articles a where a.id = v_id), p_reason);
  return v_id;
end;
$$;
revoke all on function public.save_help_article(text, text, text, public.support_category, boolean, text) from public, anon;
grant execute on function public.save_help_article(text, text, text, public.support_category, boolean, text) to authenticated;

create table public.moderation_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete restrict,
  subject_type public.moderation_subject not null,
  subject_id uuid not null,
  reason public.moderation_reason not null,
  details text check (details is null or length(details) <= 1000),
  status public.moderation_report_status not null default 'open',
  city_id uuid references public.cities(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index moderation_reports_one_open on public.moderation_reports(reporter_id, subject_type, subject_id)
  where status = 'open';
create index moderation_reports_queue on public.moderation_reports(status, created_at);
create index moderation_reports_subject on public.moderation_reports(subject_type, subject_id);
create index moderation_reports_city on public.moderation_reports(city_id);
create trigger moderation_reports_updated_at before update on public.moderation_reports
for each row execute function public.set_updated_at();

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.moderation_reports(id) on delete restrict,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  action public.moderation_action_type not null,
  reason text not null check (length(trim(reason)) >= 10),
  before_row jsonb,
  after_row jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index moderation_actions_report on public.moderation_actions(report_id, created_at);
create index moderation_actions_actor on public.moderation_actions(actor_id);
create trigger moderation_actions_updated_at before update on public.moderation_actions
for each row execute function public.set_updated_at();
create trigger moderation_actions_append_only before update or delete on public.moderation_actions
for each row execute function app_private.reject_append_only_change();

alter table public.moderation_reports enable row level security;
alter table public.moderation_actions enable row level security;
create policy moderation_reports_reporter_read on public.moderation_reports for select to authenticated
using (reporter_id = (select auth.uid()));
create policy moderation_reports_staff_read on public.moderation_reports for select to authenticated
using (app_private.is_moderation_staff()
  or (city_id is not null and app_private.has_staff_role('city_manager') and app_private.staff_city_scope(city_id)));
create policy moderation_actions_staff_read on public.moderation_actions for select to authenticated
using (app_private.is_moderation_staff());
revoke all on public.moderation_reports, public.moderation_actions from anon, authenticated;
grant select on public.moderation_reports, public.moderation_actions to authenticated;

create function public.report_content(p_subject_type public.moderation_subject, p_subject_id uuid,
  p_reason public.moderation_reason, p_details text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_city uuid;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_subject_id is null then raise exception 'subject required' using errcode = '22023'; end if;
  if (select count(*) from public.moderation_reports where reporter_id = v_uid
    and created_at > now() - interval '1 day') >= 20 then
    raise exception 'report limit reached for today' using errcode = '54000'; end if;
  if p_subject_type = 'professional' then
    select city_id into v_city from public.professional_profiles where id = p_subject_id;
  end if;
  select id into v_id from public.moderation_reports where reporter_id = v_uid
    and subject_type = p_subject_type and subject_id = p_subject_id and status = 'open';
  if v_id is not null then return v_id; end if;
  insert into public.moderation_reports(reporter_id, subject_type, subject_id, reason, details, city_id)
  values (v_uid, p_subject_type, p_subject_id, p_reason, nullif(trim(coalesce(p_details, '')), ''), v_city)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.report_content(public.moderation_subject, uuid, public.moderation_reason, text) from public, anon;
grant execute on function public.report_content(public.moderation_subject, uuid, public.moderation_reason, text) to authenticated;

-- Moderator decision. Effects that exist today are applied here: removing a review
-- hides it, and a temporary suspension of a professional suspends their profile.
-- Other subject types record the decision; their effect lands with those tables.
create function public.decide_moderation_report(p_report_id uuid, p_action public.moderation_action_type,
  p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_report public.moderation_reports%rowtype; v_before jsonb; v_after jsonb; v_id uuid;
begin
  if auth.uid() is null or not app_private.is_moderation_staff() then
    raise exception 'moderator required' using errcode = '42501'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'decision reason required' using errcode = '22023'; end if;
  select * into v_report from public.moderation_reports where id = p_report_id for update;
  if not found or v_report.status not in ('open', 'escalated') then
    raise exception 'open report not found' using errcode = 'P0002'; end if;
  if v_report.subject_type = 'review' and p_action = 'remove' then
    select to_jsonb(r) into v_before from public.reviews r where r.id = v_report.subject_id for update;
    update public.reviews set status = 'hidden', hidden_reason = p_reason
    where id = v_report.subject_id and status = 'published';
    select to_jsonb(r) into v_after from public.reviews r where r.id = v_report.subject_id;
  elsif v_report.subject_type = 'professional' and p_action = 'temporary_suspend' then
    select to_jsonb(p) into v_before from public.professional_profiles p where p.id = v_report.subject_id for update;
    update public.professional_profiles set status = 'suspended' where id = v_report.subject_id;
    select to_jsonb(p) into v_after from public.professional_profiles p where p.id = v_report.subject_id;
  end if;
  insert into public.moderation_actions(report_id, actor_id, action, reason, before_row, after_row)
  values (p_report_id, auth.uid(), p_action, p_reason, v_before, v_after) returning id into v_id;
  update public.moderation_reports set status = case p_action
    when 'dismiss' then 'dismissed'::public.moderation_report_status
    when 'approve' then 'dismissed'::public.moderation_report_status
    when 'escalate' then 'escalated'::public.moderation_report_status
    else 'actioned'::public.moderation_report_status end
  where id = p_report_id;
  perform public.log_audit('moderation.decide', 'moderation_reports', p_report_id,
    to_jsonb(v_report), jsonb_build_object('action', p_action, 'subject_after', v_after), p_reason);
  return v_id;
end;
$$;
revoke all on function public.decide_moderation_report(uuid, public.moderation_action_type, text) from public, anon;
grant execute on function public.decide_moderation_report(uuid, public.moderation_action_type, text) to authenticated;

create table public.fraud_flags (
  id uuid primary key default gen_random_uuid(),
  subject_user_id uuid not null references public.profiles(id) on delete restrict,
  rule_code text not null check (rule_code ~ '^[a-z][a-z0-9_]{2,59}$'),
  severity public.fraud_flag_severity not null,
  status public.fraud_flag_status not null default 'open',
  reason text not null check (length(trim(reason)) >= 10),
  related_entity_type text check (related_entity_type is null or related_entity_type ~ '^[a-z][a-z_]{2,39}$'),
  related_entity_id uuid,
  reviewed_by uuid references public.profiles(id) on delete restrict,
  reviewed_at timestamptz,
  review_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index fraud_flags_one_open on public.fraud_flags(subject_user_id, rule_code,
  coalesce(related_entity_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where status in ('open', 'reviewing');
create index fraud_flags_queue on public.fraud_flags(severity, status, created_at);
create index fraud_flags_subject on public.fraud_flags(subject_user_id, status);
create index fraud_flags_reviewed_by on public.fraud_flags(reviewed_by);
create trigger fraud_flags_updated_at before update on public.fraud_flags
for each row execute function public.set_updated_at();
alter table public.fraud_flags enable row level security;
create policy fraud_flags_staff_read on public.fraud_flags for select to authenticated
using (app_private.is_moderation_staff());
revoke all on public.fraud_flags from anon, authenticated;
grant select on public.fraud_flags to authenticated;

-- Internal and service-role writer used by detection rules.
create function app_private.raise_fraud_flag(p_subject uuid, p_rule text, p_severity public.fraud_flag_severity,
  p_reason text, p_entity_type text, p_entity_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from public.fraud_flags where subject_user_id = p_subject and rule_code = p_rule
    and coalesce(related_entity_id, '00000000-0000-0000-0000-000000000000'::uuid) =
      coalesce(p_entity_id, '00000000-0000-0000-0000-000000000000'::uuid)
    and status in ('open', 'reviewing');
  if v_id is not null then return v_id; end if;
  insert into public.fraud_flags(subject_user_id, rule_code, severity, reason, related_entity_type, related_entity_id)
  values (p_subject, p_rule, p_severity, p_reason, p_entity_type, p_entity_id) returning id into v_id;
  return v_id;
end;
$$;
revoke all on function app_private.raise_fraud_flag(uuid, text, public.fraud_flag_severity, text, text, uuid)
from public, anon, authenticated;

create function public.raise_fraud_flag(p_subject uuid, p_rule text, p_severity public.fraud_flag_severity,
  p_reason text, p_entity_type text default null, p_entity_id uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  return app_private.raise_fraud_flag(p_subject, p_rule, p_severity, p_reason, p_entity_type, p_entity_id);
end;
$$;
revoke all on function public.raise_fraud_flag(uuid, text, public.fraud_flag_severity, text, text, uuid)
from public, anon, authenticated;
grant execute on function public.raise_fraud_flag(uuid, text, public.fraud_flag_severity, text, text, uuid)
to service_role;

-- Fake review controls (PRD 15.3). When a provider collects three or more 5-star reviews
-- in 30 days from accounts created in the same week, flag the provider for review. The
-- flag warns staff; it does not hide reviews. Device and payment fingerprint checks need
-- data B5 does not have (one device row per account; no payments until B4).
create function app_private.flag_review_ring() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_week timestamptz; v_count integer;
begin
  if new.direction <> 'customer_to_provider' or new.rating_overall <> 5 or new.professional_id is null then
    return null; end if;
  select date_trunc('week', created_at) into v_week from public.profiles where id = new.author_id;
  select count(*) into v_count from public.reviews r join public.profiles a on a.id = r.author_id
  where r.professional_id = new.professional_id and r.direction = 'customer_to_provider'
    and r.rating_overall = 5 and r.status = 'published' and r.deleted_at is null
    and r.created_at >= now() - interval '30 days' and date_trunc('week', a.created_at) = v_week;
  if v_count >= 3 then
    perform app_private.raise_fraud_flag(new.subject_user_id, 'review_ring_same_week', 'medium',
      v_count || ' five-star reviews in 30 days from accounts created the same week',
      'professional_profile', new.professional_id);
  end if;
  return null;
end;
$$;
revoke all on function app_private.flag_review_ring() from public, anon, authenticated;
create trigger reviews_flag_ring after insert on public.reviews
for each row execute function app_private.flag_review_ring();

create function public.review_fraud_flag(p_flag_id uuid, p_status public.fraud_flag_status, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_before jsonb;
begin
  if auth.uid() is null or not (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')
    or (app_private.has_staff_role('moderator') and p_status in ('reviewing', 'dismissed'))) then
    raise exception 'admin required to confirm a fraud flag' using errcode = '42501'; end if;
  if p_status = 'open' then raise exception 'choose a review outcome' using errcode = '22023'; end if;
  select to_jsonb(f) into v_before from public.fraud_flags f where f.id = p_flag_id for update;
  if v_before is null then raise exception 'flag not found' using errcode = 'P0002'; end if;
  update public.fraud_flags set status = p_status, reviewed_by = auth.uid(), reviewed_at = now(),
    review_reason = p_reason where id = p_flag_id;
  perform public.log_audit('fraud_flag.review', 'fraud_flags', p_flag_id, v_before,
    (select to_jsonb(f) from public.fraud_flags f where f.id = p_flag_id), p_reason);
  return p_flag_id;
end;
$$;
revoke all on function public.review_fraud_flag(uuid, public.fraud_flag_status, text) from public, anon;
grant execute on function public.review_fraud_flag(uuid, public.fraud_flag_status, text) to authenticated;
