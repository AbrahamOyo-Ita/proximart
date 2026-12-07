-- B5: staff cannot browse private chats. A read needs a live grant tied to a case,
-- a written reason, an audit entry, and a system note that the members can see.
-- Grants last at most 24 hours.

create type public.staff_access_case_type as enum ('support_case', 'dispute', 'message_report', 'fraud_flag');

create table public.staff_access_grants (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.profiles(id) on delete restrict,
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  case_type public.staff_access_case_type not null,
  case_id uuid not null,
  reason text not null check (length(trim(reason)) between 10 and 500),
  expires_at timestamptz not null default now() + interval '24 hours',
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_access_grants_window check (expires_at > created_at
    and expires_at <= created_at + interval '24 hours')
);
create index staff_access_grants_live on public.staff_access_grants(staff_id, conversation_id, expires_at)
  where revoked_at is null;
create index staff_access_grants_conversation on public.staff_access_grants(conversation_id, created_at desc);
create trigger staff_access_grants_updated_at before update on public.staff_access_grants
for each row execute function public.set_updated_at();
alter table public.staff_access_grants enable row level security;
create policy staff_access_grants_own_read on public.staff_access_grants for select to authenticated
using (staff_id = (select auth.uid()));
create policy staff_access_grants_admin_read on public.staff_access_grants for select to authenticated
using (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin'));
revoke all on public.staff_access_grants from anon, authenticated;
grant select on public.staff_access_grants to authenticated;

create function app_private.has_conversation_grant(p_conversation_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.is_staff() and exists (select 1 from public.staff_access_grants g
    where g.conversation_id = p_conversation_id and g.staff_id = (select auth.uid())
      and g.revoked_at is null and g.expires_at > now());
$$;
revoke all on function app_private.has_conversation_grant(uuid) from public, anon;
grant execute on function app_private.has_conversation_grant(uuid) to authenticated;

create policy conversations_staff_grant_read on public.conversations for select to authenticated
using (app_private.has_conversation_grant(id));
create policy conversation_members_staff_grant_read on public.conversation_members for select to authenticated
using (app_private.has_conversation_grant(conversation_id));
create policy messages_staff_grant_read on public.messages for select to authenticated
using (app_private.has_conversation_grant(conversation_id));
create policy message_attachments_staff_grant_read on public.message_attachments for select to authenticated
using (app_private.has_conversation_grant(conversation_id));
create policy message_reads_staff_grant_read on public.message_reads for select to authenticated
using (app_private.has_conversation_grant(conversation_id));
create policy message_deleted_content_staff_grant_read on public.message_deleted_content for select to authenticated
using (app_private.has_conversation_grant(conversation_id));

-- Permission per PRD 3.3: Support with a ticket, Resolution with an assigned dispute,
-- Moderator for a reported message, Admin and Super Admin with any of these cases.
create function public.grant_conversation_access(p_conversation_id uuid,
  p_case_type public.staff_access_case_type, p_case_id uuid, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_admin boolean; v_allowed boolean := false; v_id uuid;
  v_after jsonb; v_booking uuid;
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
    v_booking := app_private.conversation_booking(p_conversation_id);
    v_allowed := app_private.can_access_case(p_case_id) and exists (
      select 1 from public.disputes d where d.id = p_case_id and d.booking_id = v_booking);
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
revoke all on function public.grant_conversation_access(uuid, public.staff_access_case_type, uuid, text) from public, anon;
grant execute on function public.grant_conversation_access(uuid, public.staff_access_case_type, uuid, text) to authenticated;

create function public.revoke_conversation_access(p_grant_id uuid, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_before jsonb;
begin
  select to_jsonb(g) into v_before from public.staff_access_grants g where g.id = p_grant_id
    and g.revoked_at is null for update;
  if v_before is null then raise exception 'live grant not found' using errcode = 'P0002'; end if;
  if auth.uid() is null or ((v_before ->> 'staff_id')::uuid <> auth.uid() and not
    (app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin'))) then
    raise exception 'grant holder or admin required' using errcode = '42501'; end if;
  update public.staff_access_grants set revoked_at = now() where id = p_grant_id;
  perform public.log_audit('conversation.staff_access_revoke', 'staff_access_grants', p_grant_id,
    v_before, (select to_jsonb(g) from public.staff_access_grants g where g.id = p_grant_id), p_reason);
  return p_grant_id;
end;
$$;
revoke all on function public.revoke_conversation_access(uuid, text) from public, anon;
grant execute on function public.revoke_conversation_access(uuid, text) to authenticated;
