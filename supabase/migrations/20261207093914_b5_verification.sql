-- B5: identity, business, category and field verification cases. Documents are
-- Storage paths in the private verification-docs bucket, never bytes.
--
-- Field verification (PRD 15.1): a provider asks for a visit; the City Manager for the
-- provider's city claims the case, visits, uploads photos with record_field_visit and
-- decides it. Agents are not built yet, so only City Managers (and Admins) do visits.

-- Shared by every B5 function that links an uploaded object to a row: the object
-- must already exist in the named bucket, be owned by the caller, and sit under
-- the caller's own {user_id}/ prefix with a generated UUID file name.
create function app_private.assert_owned_object(p_bucket text, p_path text, p_owner uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_path is null or p_owner is null or
    p_path !~ ('^' || p_owner::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{2,5}$') then
    raise exception 'file path must be {user_id}/{uuid}.{ext}' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = p_bucket
    and o.name = p_path and o.owner_id = p_owner::text) then
    raise exception 'uploaded file not found' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function app_private.assert_owned_object(text, text, uuid) from public, anon, authenticated;

create type public.verification_level as enum ('identity', 'business', 'category', 'field');
create type public.verification_status as enum
  ('submitted', 'in_review', 'approved', 'rejected', 'cancelled');
create type public.verification_document_kind as enum
  ('nin_slip', 'national_id', 'voters_card', 'drivers_licence', 'passport', 'selfie',
   'cac_certificate', 'business_name_registration', 'trade_certificate',
   'association_card', 'licence', 'job_evidence', 'field_photo');

create table public.verification_cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  level public.verification_level not null,
  category_id uuid references public.service_categories(id) on delete restrict,
  status public.verification_status not null default 'submitted',
  assigned_to uuid references public.profiles(id) on delete restrict,
  decided_by uuid references public.profiles(id) on delete restrict,
  decided_at timestamptz,
  decision_reason text,
  documents_purged_at timestamptz,
  city_id uuid references public.cities(id) on delete restrict,
  visited_at timestamptz,
  visit_notes text check (visit_notes is null or length(trim(visit_notes)) between 10 and 2000),
  submit_idempotency_key text not null check (length(submit_idempotency_key) between 8 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, submit_idempotency_key),
  constraint verification_category_level check ((level = 'category') = (category_id is not null)),
  constraint verification_field_city check ((level = 'field') = (city_id is not null)),
  constraint verification_visit_field check (visited_at is null or level = 'field'),
  constraint verification_decision_fields check (
    (status in ('approved', 'rejected')) =
    (decided_at is not null and decided_by is not null and decision_reason is not null)),
  constraint verification_purge_after_decision check
    (documents_purged_at is null or decided_at is not null)
);
create unique index verification_cases_one_open on public.verification_cases
  (user_id, level, coalesce(category_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where status in ('submitted', 'in_review');
create index verification_cases_queue on public.verification_cases(status, created_at)
  where status in ('submitted', 'in_review');
create index verification_cases_user on public.verification_cases(user_id, created_at desc);
create index verification_cases_assigned on public.verification_cases(assigned_to);
create index verification_cases_decided_by on public.verification_cases(decided_by);
create index verification_cases_category on public.verification_cases(category_id);
create index verification_cases_city on public.verification_cases(city_id) where city_id is not null;
create index verification_cases_purge_due on public.verification_cases(decided_at)
  where documents_purged_at is null and decided_at is not null;
create trigger verification_cases_updated_at before update on public.verification_cases
for each row execute function public.set_updated_at();
alter table public.verification_cases enable row level security;
create policy verification_cases_owner_read on public.verification_cases for select to authenticated
using (user_id = (select auth.uid()));
create policy verification_cases_staff_read on public.verification_cases for select to authenticated
using (app_private.has_staff_role('verification') or app_private.has_staff_role('admin')
  or app_private.has_staff_role('super_admin'));
create policy verification_cases_city_manager_read on public.verification_cases for select to authenticated
using (level = 'field' and app_private.has_staff_role('city_manager') and app_private.staff_city_scope(city_id));
revoke all on public.verification_cases from anon, authenticated;
grant select on public.verification_cases to authenticated;

create table public.verification_documents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.verification_cases(id) on delete restrict,
  kind public.verification_document_kind not null,
  storage_path text not null unique,
  mime_type text not null check (mime_type in
    ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index verification_documents_case on public.verification_documents(case_id);
create trigger verification_documents_updated_at before update on public.verification_documents
for each row execute function public.set_updated_at();
alter table public.verification_documents enable row level security;
-- Metadata only. File reads go through open_verification_document, which audits them.
create policy verification_documents_owner_read on public.verification_documents for select to authenticated
using (exists (select 1 from public.verification_cases c
  where c.id = case_id and c.user_id = (select auth.uid())));
create policy verification_documents_staff_read on public.verification_documents for select to authenticated
using (app_private.has_staff_role('verification') or app_private.has_staff_role('admin')
  or app_private.has_staff_role('super_admin'));
create policy verification_documents_city_manager_read on public.verification_documents for select to authenticated
using (exists (select 1 from public.verification_cases c where c.id = case_id and c.level = 'field'
  and app_private.has_staff_role('city_manager') and app_private.staff_city_scope(c.city_id)));
revoke all on public.verification_documents from anon, authenticated;
grant select on public.verification_documents to authenticated;

-- Owner submits a case with already-uploaded files.
-- p_documents: [{"kind":"selfie","storage_path":"{uid}/{uuid}.jpg","mime_type":"image/jpeg","size_bytes":123}]
create function public.submit_verification(p_level public.verification_level,
  p_category_id uuid, p_documents jsonb, p_idempotency_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_doc jsonb; v_kinds text[]; v_city uuid;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and deleted_at is null) then
    raise exception 'active account required' using errcode = '42501'; end if;
  if length(coalesce(p_idempotency_key, '')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode = '22023'; end if;
  select id into v_id from public.verification_cases
  where user_id = v_uid and submit_idempotency_key = p_idempotency_key;
  if v_id is not null then return v_id; end if;
  if p_level is null or (p_level = 'category') <> (p_category_id is not null) then
    raise exception 'category is required for category verification only' using errcode = '22023'; end if;
  if p_category_id is not null and not exists
    (select 1 from public.service_categories where id = p_category_id and is_active) then
    raise exception 'category not found' using errcode = 'P0002'; end if;
  if exists (select 1 from public.verification_cases where user_id = v_uid and level = p_level
    and category_id is not distinct from p_category_id and status = 'approved') then
    raise exception 'already verified at this level' using errcode = '23505'; end if;
  if p_level = 'field' then
    -- A field case is a visit request: the City Manager adds the photos after the visit.
    select city_id into v_city from public.professional_profiles
    where owner_id = v_uid and deleted_at is null;
    if v_city is null then
      raise exception 'field visits are for providers with a business location' using errcode = '42501'; end if;
    if coalesce(jsonb_array_length(case when jsonb_typeof(p_documents) = 'array' then p_documents end), 0) <> 0 then
      raise exception 'field photos are added by the visiting City Manager' using errcode = '22023'; end if;
  elsif jsonb_typeof(p_documents) is distinct from 'array'
    or jsonb_array_length(p_documents) not between 1 and 6 then
    raise exception 'between 1 and 6 documents required' using errcode = '22023'; end if;
  select array_agg(d ->> 'kind') into v_kinds from jsonb_array_elements(p_documents) d;
  if p_level = 'identity' and not ('selfie' = any(v_kinds) and v_kinds &&
    array['nin_slip', 'national_id', 'voters_card', 'drivers_licence', 'passport']) then
    raise exception 'identity needs an ID document and a live selfie' using errcode = '22023'; end if;
  if p_level = 'business' and not (v_kinds && array['cac_certificate', 'business_name_registration']) then
    raise exception 'business needs a CAC or business name document' using errcode = '22023'; end if;
  if (v_kinds && array['field_photo']) then
    raise exception 'field photos are added by the visiting City Manager' using errcode = '22023'; end if;

  insert into public.verification_cases(user_id, level, category_id, city_id, submit_idempotency_key)
  values (v_uid, p_level, p_category_id, v_city, p_idempotency_key) returning id into v_id;
  if p_level = 'field' then
    perform app_private.enqueue_service_notice(v_uid, 'verification.field_requested', v_id);
    return v_id;
  end if;
  for v_doc in select * from jsonb_array_elements(p_documents) loop
    perform app_private.assert_owned_object('verification-docs', v_doc ->> 'storage_path', v_uid);
    insert into public.verification_documents(case_id, kind, storage_path, mime_type, size_bytes)
    values (v_id, (v_doc ->> 'kind')::public.verification_document_kind, v_doc ->> 'storage_path',
      v_doc ->> 'mime_type', (v_doc ->> 'size_bytes')::bigint);
  end loop;
  return v_id;
end;
$$;
revoke all on function public.submit_verification(public.verification_level, uuid, jsonb, text) from public, anon;
grant execute on function public.submit_verification(public.verification_level, uuid, jsonb, text) to authenticated;

-- Who may work a case: Verification Officers for document levels; the City Manager of
-- the provider's city for field visits. Admin and Super Admin may do either.
create function app_private.can_work_verification(p_level public.verification_level, p_city_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')
    or case when p_level = 'field' then app_private.has_staff_role('city_manager')
      and app_private.staff_city_scope(p_city_id)
      else app_private.has_staff_role('verification') end);
$$;
revoke all on function app_private.can_work_verification(public.verification_level, uuid) from public, anon;
grant execute on function app_private.can_work_verification(public.verification_level, uuid) to authenticated;

-- A Verification Officer (or, for field cases, the City Manager) takes an open case.
-- Audited because it starts document access.
create function public.claim_verification_case(p_case_id uuid, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_before jsonb; v_after jsonb;
begin
  if auth.uid() is null then raise exception 'staff account required' using errcode = '42501'; end if;
  select to_jsonb(c) into v_before from public.verification_cases c
  where c.id = p_case_id and c.status in ('submitted', 'in_review') for update;
  if v_before is null then raise exception 'open case not found' using errcode = 'P0002'; end if;
  if not app_private.can_work_verification((v_before ->> 'level')::public.verification_level,
    (v_before ->> 'city_id')::uuid) then
    raise exception 'verification officer or City Manager for this city required' using errcode = '42501'; end if;
  if (v_before ->> 'user_id')::uuid = auth.uid() then
    raise exception 'staff cannot review their own case' using errcode = '42501'; end if;
  update public.verification_cases set status = 'in_review', assigned_to = auth.uid() where id = p_case_id;
  select to_jsonb(c) into v_after from public.verification_cases c where c.id = p_case_id;
  perform public.log_audit('verification.claim', 'verification_cases', p_case_id, v_before, v_after, p_reason);
  return p_case_id;
end;
$$;
revoke all on function public.claim_verification_case(uuid, text) from public, anon;
grant execute on function public.claim_verification_case(uuid, text) to authenticated;

-- Returns the object path for one document after writing the audit entry. The Edge
-- Function then issues a signed URL that expires in 10 minutes.
create function public.open_verification_document(p_document_id uuid, p_reason text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_path text; v_case_id uuid; v_case public.verification_cases%rowtype;
begin
  select d.storage_path, d.case_id into v_path, v_case_id
  from public.verification_documents d where d.id = p_document_id;
  if v_path is null then raise exception 'document not found' using errcode = 'P0002'; end if;
  select * into v_case from public.verification_cases where id = v_case_id;
  if auth.uid() is null or not (
    (app_private.can_work_verification(v_case.level, v_case.city_id) and v_case.status in ('submitted', 'in_review')
      and v_case.assigned_to = auth.uid())
    or app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')) then
    raise exception 'open assigned case required' using errcode = '42501'; end if;
  perform public.log_audit('verification_document.view', 'verification_documents',
    p_document_id, null, null, p_reason);
  return v_path;
end;
$$;
revoke all on function public.open_verification_document(uuid, text) from public, anon;
grant execute on function public.open_verification_document(uuid, text) to authenticated;

create function public.decide_verification(p_case_id uuid, p_decision public.verification_status,
  p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.verification_cases%rowtype; v_after jsonb;
  v_event public.integrity_event_type;
begin
  if auth.uid() is null then raise exception 'staff account required' using errcode = '42501'; end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'decision must be approved or rejected' using errcode = '22023'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'decision reason required' using errcode = '22023'; end if;
  select * into v_row from public.verification_cases where id = p_case_id for update;
  if not found then raise exception 'case not found' using errcode = 'P0002'; end if;
  if not app_private.can_work_verification(v_row.level, v_row.city_id) then
    raise exception 'verification officer or City Manager for this city required' using errcode = '42501'; end if;
  if v_row.status not in ('submitted', 'in_review') then
    raise exception 'case already decided' using errcode = '22023'; end if;
  if v_row.user_id = auth.uid() then
    raise exception 'staff cannot decide their own case' using errcode = '42501'; end if;
  if v_row.level = 'field' and v_row.assigned_to is distinct from auth.uid()
    and not (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin')) then
    raise exception 'only the visiting City Manager decides a field case' using errcode = '42501'; end if;
  if v_row.level = 'field' and p_decision = 'approved' and v_row.visited_at is null then
    raise exception 'record the field visit before approving' using errcode = '22023'; end if;
  update public.verification_cases set status = p_decision, decided_by = auth.uid(),
    decided_at = now(), decision_reason = p_reason, assigned_to = coalesce(assigned_to, auth.uid())
  where id = p_case_id;
  select to_jsonb(c) into v_after from public.verification_cases c where c.id = p_case_id;
  perform public.log_audit('verification.decide', 'verification_cases', p_case_id,
    to_jsonb(v_row), v_after, p_reason);
  if p_decision = 'approved' then
    v_event := (v_row.level::text || '_verified')::public.integrity_event_type;
    -- Points are informational; the scorer reads approved cases for the verification factor.
    perform app_private.record_integrity_event(v_row.user_id, v_event, 0::smallint,
      'Verification approved: ' || v_row.level::text, 'verification_case', p_case_id, auth.uid());
  end if;
  perform app_private.enqueue_service_notice(v_row.user_id, 'verification.' || p_decision::text, p_case_id);
  return p_case_id;
end;
$$;
revoke all on function public.decide_verification(uuid, public.verification_status, text) from public, anon;
grant execute on function public.decide_verification(uuid, public.verification_status, text) to authenticated;

-- The assigned City Manager records the visit: 1 to 6 photos they uploaded to
-- verification-docs under their own prefix, and notes on what they saw.
-- p_photos: [{"storage_path":"{manager_uid}/{uuid}.jpg","mime_type":"image/jpeg","size_bytes":123}]
create function public.record_field_visit(p_case_id uuid, p_photos jsonb, p_notes text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.verification_cases%rowtype; v_photo jsonb; v_after jsonb;
begin
  select * into v_row from public.verification_cases where id = p_case_id for update;
  if not found or v_row.level <> 'field' then raise exception 'field case not found' using errcode = 'P0002'; end if;
  if auth.uid() is null or v_row.assigned_to is distinct from auth.uid() or v_row.status <> 'in_review'
    or not app_private.can_work_verification(v_row.level, v_row.city_id) then
    raise exception 'claim this field case before recording the visit' using errcode = '42501'; end if;
  if v_row.visited_at is not null then raise exception 'visit already recorded' using errcode = '23505'; end if;
  if length(trim(coalesce(p_notes, ''))) not between 10 and 2000 then
    raise exception 'visit notes must be 10 to 2000 characters' using errcode = '22023'; end if;
  if jsonb_typeof(p_photos) is distinct from 'array' or jsonb_array_length(p_photos) not between 1 and 6 then
    raise exception 'between 1 and 6 visit photos required' using errcode = '22023'; end if;
  for v_photo in select * from jsonb_array_elements(p_photos) loop
    perform app_private.assert_owned_object('verification-docs', v_photo ->> 'storage_path', auth.uid());
    insert into public.verification_documents(case_id, kind, storage_path, mime_type, size_bytes)
    values (p_case_id, 'field_photo', v_photo ->> 'storage_path', v_photo ->> 'mime_type',
      (v_photo ->> 'size_bytes')::bigint);
  end loop;
  update public.verification_cases set visited_at = now(), visit_notes = trim(p_notes) where id = p_case_id;
  select to_jsonb(c) into v_after from public.verification_cases c where c.id = p_case_id;
  perform public.log_audit('verification.field_visit', 'verification_cases', p_case_id, to_jsonb(v_row), v_after,
    'Field visit recorded: ' || trim(p_notes));
  return p_case_id;
end;
$$;
revoke all on function public.record_field_visit(uuid, jsonb, text) from public, anon;
grant execute on function public.record_field_visit(uuid, jsonb, text) to authenticated;

-- Files are removed by the storage worker (Storage API), not by SQL: Supabase blocks
-- direct deletes from storage.objects. This job queues each file, deletes the document
-- rows and keeps the case and its decision.
select pgmq.create('storage_deletions');

create function public.purge_verification_documents() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_case record; v_doc record; v_count integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  for v_case in select id from public.verification_cases
    where decided_at < now() - interval '90 days' and documents_purged_at is null
    order by decided_at limit 200 for update skip locked loop
    for v_doc in select id, storage_path from public.verification_documents where case_id = v_case.id loop
      perform pgmq.send('storage_deletions', jsonb_build_object('bucket', 'verification-docs',
        'path', v_doc.storage_path, 'reason', 'verification_retention', 'source_id', v_case.id));
      delete from public.verification_documents where id = v_doc.id;
      v_count := v_count + 1;
    end loop;
    update public.verification_cases set documents_purged_at = now() where id = v_case.id;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.purge_verification_documents() from public, anon, authenticated;
grant execute on function public.purge_verification_documents() to service_role;

select cron.schedule('proximart-purge-verification-documents', '20 2 * * *',
  'select public.purge_verification_documents()');
