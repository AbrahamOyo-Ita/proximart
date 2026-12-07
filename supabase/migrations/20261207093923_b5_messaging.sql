-- B5: chat. Every conversation is tied to a transaction context, members are derived
-- from that context, and all writes go through functions that enforce membership,
-- blocks, rate limits and the 10-minute delete-for-everyone rule.

create type public.conversation_context as enum
  ('service_request', 'booking', 'product', 'order', 'rental', 'space', 'support', 'dispute');
create type public.message_kind as enum
  ('text', 'image', 'voice', 'document', 'product_card', 'quote_card', 'booking_card', 'location', 'system');
create type public.message_report_reason as enum
  ('fraud', 'harassment', 'hate_speech', 'sexual_content', 'spam', 'off_platform_payment',
   'privacy_violation', 'other');
create type public.message_report_status as enum ('open', 'actioned', 'dismissed');

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  context_type public.conversation_context not null,
  context_id uuid not null,
  -- Typed links for the contexts that exist today. Products, orders, rentals, spaces,
  -- support and disputes add theirs when chat is wired to them.
  request_id uuid references public.service_requests(id) on delete restrict,
  booking_id uuid references public.bookings(id) on delete restrict,
  pair_low uuid not null references public.profiles(id) on delete restrict,
  pair_high uuid not null references public.profiles(id) on delete restrict,
  created_by uuid not null references public.profiles(id) on delete restrict,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_pair_order check (pair_low < pair_high),
  constraint conversations_typed_context check (case context_type
    when 'service_request' then request_id = context_id and booking_id is null
    when 'booking' then booking_id = context_id and request_id is null
    else false end),
  unique (context_type, context_id, pair_low, pair_high)
);
create index conversations_request on public.conversations(request_id) where request_id is not null;
create index conversations_booking on public.conversations(booking_id) where booking_id is not null;
create index conversations_pair_high on public.conversations(pair_high);
create index conversations_created_by on public.conversations(created_by, created_at desc);
create index conversations_last_message on public.conversations(last_message_at desc);
create trigger conversations_updated_at before update on public.conversations
for each row execute function public.set_updated_at();

create table public.conversation_members (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  last_read_at timestamptz,
  muted boolean not null default false,
  left_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (conversation_id, user_id)
);
create index conversation_members_user on public.conversation_members(user_id, conversation_id)
  where left_at is null;
create trigger conversation_members_updated_at before update on public.conversation_members
for each row execute function public.set_updated_at();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  sender_id uuid references public.profiles(id) on delete restrict,
  kind public.message_kind not null,
  body text check (body is null or length(body) between 1 and 4000),
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object' and length(metadata::text) <= 4000),
  client_id uuid,
  deleted_for_everyone_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint messages_sender_kind check ((kind = 'system') = (sender_id is null)),
  constraint messages_client_id check (sender_id is null or client_id is not null),
  constraint messages_text_body check (kind <> 'text' or body is not null or deleted_for_everyone_at is not null),
  unique (sender_id, client_id)
);
create index messages_conversation_time on public.messages(conversation_id, created_at desc, id);
create index messages_sender_time on public.messages(sender_id, created_at desc);
create trigger messages_updated_at before update on public.messages
for each row execute function public.set_updated_at();

-- Content removed with "delete for everyone" moves here, so evidence survives for a
-- later case. Only staff with a live access grant can read it (b5_staff_chat_access).
create table public.message_deleted_content (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null unique references public.messages(id) on delete restrict,
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  body text,
  metadata jsonb not null,
  deleted_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index message_deleted_content_conversation on public.message_deleted_content(conversation_id);
create index message_deleted_content_deleted_by on public.message_deleted_content(deleted_by);
create trigger message_deleted_content_updated_at before update on public.message_deleted_content
for each row execute function public.set_updated_at();
create trigger message_deleted_content_append_only before update or delete on public.message_deleted_content
for each row execute function app_private.reject_append_only_change();

create table public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete restrict,
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  duration_seconds integer check (duration_seconds is null or duration_seconds between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint message_attachments_limits check (
    (mime_type in ('image/jpeg', 'image/png', 'image/webp') and size_bytes <= 8388608) or
    (mime_type in ('audio/webm', 'audio/ogg', 'audio/mp4', 'audio/aac') and size_bytes <= 5242880
      and duration_seconds is not null) or
    (mime_type = 'application/pdf' and size_bytes <= 10485760))
);
create index message_attachments_message on public.message_attachments(message_id);
create index message_attachments_conversation on public.message_attachments(conversation_id);
create trigger message_attachments_updated_at before update on public.message_attachments
for each row execute function public.set_updated_at();

create table public.message_reads (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete restrict,
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  read_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (message_id, user_id)
);
create index message_reads_conversation on public.message_reads(conversation_id, read_at desc);
create index message_reads_user on public.message_reads(user_id);
create trigger message_reads_updated_at before update on public.message_reads
for each row execute function public.set_updated_at();

create table public.message_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete restrict,
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  reporter_id uuid not null references public.profiles(id) on delete restrict,
  reason public.message_report_reason not null,
  details text check (details is null or length(details) <= 1000),
  status public.message_report_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (message_id, reporter_id)
);
create index message_reports_queue on public.message_reports(status, created_at);
create index message_reports_conversation on public.message_reports(conversation_id);
create index message_reports_reporter on public.message_reports(reporter_id);
create trigger message_reports_updated_at before update on public.message_reports
for each row execute function public.set_updated_at();

-- Account-level privacy switches used by chat and calls (PRD 14.3, 14.6, 14.7).
create table public.communication_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete restrict,
  allow_calls boolean not null default true,
  read_receipts boolean not null default true,
  allow_phone_reveal boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger communication_preferences_updated_at before update on public.communication_preferences
for each row execute function public.set_updated_at();

create function app_private.is_conversation_member(p_conversation_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversation_members m
    where m.conversation_id = p_conversation_id and m.user_id = (select auth.uid())
      and m.left_at is null);
$$;
revoke all on function app_private.is_conversation_member(uuid) from public, anon;
grant execute on function app_private.is_conversation_member(uuid) to authenticated;

-- A conversation is linked to a case when its booking, or the booking created from
-- its request, has a dispute that is not closed.
create function app_private.conversation_has_open_dispute(p_conversation_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c
    join public.disputes d on d.status <> 'closed' and d.booking_id in (
      select b.id from public.bookings b where b.id = c.booking_id or b.request_id = c.request_id)
    where c.id = p_conversation_id);
$$;
revoke all on function app_private.conversation_has_open_dispute(uuid) from public, anon, authenticated;

-- The booking behind a conversation, directly or through its request.
create function app_private.conversation_booking(p_conversation_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select b.id from public.conversations c join public.bookings b
    on b.id = c.booking_id or b.request_id = c.request_id
  where c.id = p_conversation_id limit 1;
$$;
revoke all on function app_private.conversation_booking(uuid) from public, anon, authenticated;

-- Who may talk inside a context. is_customer marks the side that must be in every pair,
-- so two invited providers can never open a thread with each other.
create function app_private.context_parties(p_type public.conversation_context, p_id uuid)
returns table(user_id uuid, is_customer boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_type = 'booking' then
    return query
      select b.customer_id, true from public.bookings b where b.id = p_id and b.deleted_at is null
      union all
      select p.owner_id, false from public.bookings b join public.professional_profiles p
        on p.id = b.professional_id where b.id = p_id and b.deleted_at is null;
  elsif p_type = 'service_request' then
    return query
      select r.customer_id, true from public.service_requests r where r.id = p_id
      union all
      select p.owner_id, false from public.request_invitations i
        join public.professional_profiles p on p.id = i.professional_id
      where i.request_id = p_id and p.deleted_at is null;
  else
    raise exception 'chat for % is not available yet', p_type using errcode = '0A000';
  end if;
end;
$$;
revoke all on function app_private.context_parties(public.conversation_context, uuid) from public, anon, authenticated;

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_deleted_content enable row level security;
alter table public.message_attachments enable row level security;
alter table public.message_reads enable row level security;
alter table public.message_reports enable row level security;
alter table public.communication_preferences enable row level security;

create policy conversations_member_read on public.conversations for select to authenticated
using (app_private.is_conversation_member(id));
create policy conversation_members_member_read on public.conversation_members for select to authenticated
using (app_private.is_conversation_member(conversation_id));
create policy conversation_members_self_update on public.conversation_members for update to authenticated
using (user_id = (select auth.uid()) and left_at is null)
with check (user_id = (select auth.uid()));
create policy messages_member_read on public.messages for select to authenticated
using (app_private.is_conversation_member(conversation_id));
create policy message_attachments_member_read on public.message_attachments for select to authenticated
using (app_private.is_conversation_member(conversation_id) and exists (select 1 from public.messages m
  where m.id = message_id and m.deleted_for_everyone_at is null));
create policy message_reads_member_read on public.message_reads for select to authenticated
using (app_private.is_conversation_member(conversation_id));
create policy message_reports_reporter_read on public.message_reports for select to authenticated
using (reporter_id = (select auth.uid()));
create policy message_reports_moderator_read on public.message_reports for select to authenticated
using (app_private.has_staff_role('moderator') or app_private.has_staff_role('admin')
  or app_private.has_staff_role('super_admin'));
create policy communication_preferences_owner_read on public.communication_preferences
for select to authenticated using (user_id = (select auth.uid()));
create policy communication_preferences_owner_insert on public.communication_preferences
for insert to authenticated with check (user_id = (select auth.uid()));
create policy communication_preferences_owner_update on public.communication_preferences
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.conversations, public.conversation_members, public.messages,
  public.message_deleted_content, public.message_attachments, public.message_reads,
  public.message_reports, public.communication_preferences from anon, authenticated;
grant select on public.conversations, public.conversation_members, public.messages,
  public.message_deleted_content, public.message_attachments, public.message_reads,
  public.message_reports, public.communication_preferences to authenticated;
grant update (muted) on public.conversation_members to authenticated;
grant insert (user_id, allow_calls, read_receipts, allow_phone_reveal),
  update (allow_calls, read_receipts, allow_phone_reveal) on public.communication_preferences to authenticated;

-- Reuses the thread for the same context and the same two people.
create function public.get_or_create_conversation(p_context_type public.conversation_context,
  p_context_id uuid, p_other_user_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_low uuid; v_high uuid; v_id uuid;
  v_me_customer boolean; v_other_customer boolean;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_other_user_id is null or p_other_user_id = v_uid then
    raise exception 'another person is required' using errcode = '22023'; end if;
  select bool_or(is_customer) into v_me_customer
  from app_private.context_parties(p_context_type, p_context_id) where user_id = v_uid;
  select bool_or(is_customer) into v_other_customer
  from app_private.context_parties(p_context_type, p_context_id) where user_id = p_other_user_id;
  if v_me_customer is null or v_other_customer is null or not (v_me_customer or v_other_customer) then
    raise exception 'both people must be parties to this context' using errcode = '42501'; end if;
  if app_private.is_blocked(v_uid, p_other_user_id) then
    raise exception 'messaging is blocked between these accounts' using errcode = '42501'; end if;
  v_low := least(v_uid, p_other_user_id); v_high := greatest(v_uid, p_other_user_id);
  select id into v_id from public.conversations where context_type = p_context_type
    and context_id = p_context_id and pair_low = v_low and pair_high = v_high;
  if v_id is not null then return v_id; end if;
  perform pg_advisory_xact_lock(hashtextextended('conversation-create:' || v_uid::text, 0));
  if (select count(*) from public.conversations where created_by = v_uid
    and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too many new conversations; try again later' using errcode = '54000'; end if;
  insert into public.conversations(context_type, context_id, request_id, booking_id,
    pair_low, pair_high, created_by)
  values (p_context_type, p_context_id,
    case when p_context_type = 'service_request' then p_context_id end,
    case when p_context_type = 'booking' then p_context_id end, v_low, v_high, v_uid)
  on conflict (context_type, context_id, pair_low, pair_high) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.conversations where context_type = p_context_type
      and context_id = p_context_id and pair_low = v_low and pair_high = v_high;
    return v_id;
  end if;
  insert into public.conversation_members(conversation_id, user_id)
  values (v_id, v_uid), (v_id, p_other_user_id);
  return v_id;
end;
$$;
revoke all on function public.get_or_create_conversation(public.conversation_context, uuid, uuid) from public, anon;
grant execute on function public.get_or_create_conversation(public.conversation_context, uuid, uuid) to authenticated;

-- p_attachments: [{"storage_path":"{conversation_id}/{uid}/{uuid}.jpg","mime_type":"image/jpeg",
--   "size_bytes":1,"duration_seconds":null}]
-- A repeated client_id returns the stored row, so the offline outbox can retry safely.
create function public.send_message(p_conversation_id uuid, p_kind public.message_kind,
  p_body text, p_metadata jsonb, p_client_id uuid, p_attachments jsonb default '[]'::jsonb)
returns public.messages
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_row public.messages%rowtype; v_conv public.conversations%rowtype;
  v_meta jsonb := coalesce(p_metadata, '{}'::jsonb); v_att jsonb := coalesce(p_attachments, '[]'::jsonb);
  v_item jsonb; v_booking public.bookings%rowtype; v_has_transaction boolean; v_active boolean;
  v_other uuid; v_count integer; v_pattern text;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_client_id is null then raise exception 'client_id required' using errcode = '22023'; end if;
  select * into v_row from public.messages where sender_id = v_uid and client_id = p_client_id;
  if found then
    if v_row.conversation_id <> p_conversation_id then
      raise exception 'client_id reused for another conversation' using errcode = '23505'; end if;
    return v_row;
  end if;
  select * into v_conv from public.conversations where id = p_conversation_id;
  if not found or not exists (select 1 from public.conversation_members where conversation_id = p_conversation_id
    and user_id = v_uid and left_at is null) then
    raise exception 'conversation member required' using errcode = '42501'; end if;
  for v_other in select user_id from public.conversation_members
    where conversation_id = p_conversation_id and user_id <> v_uid loop
    if app_private.is_blocked(v_uid, v_other) then
      raise exception 'messaging is blocked between these accounts' using errcode = '42501'; end if;
  end loop;
  perform pg_advisory_xact_lock(hashtextextended('message-send:' || v_uid::text, 0));
  if (select count(*) from public.messages where sender_id = v_uid
    and created_at > now() - interval '1 minute') >= 60 then
    raise exception 'message rate limit reached; wait a moment' using errcode = '54000'; end if;
  if jsonb_typeof(v_meta) <> 'object' or jsonb_typeof(v_att) <> 'array' then
    raise exception 'invalid metadata or attachments' using errcode = '22023'; end if;

  select * into v_booking from public.bookings where id = app_private.conversation_booking(p_conversation_id);
  v_has_transaction := found;
  v_active := v_has_transaction and v_booking.status in
    ('confirmed', 'on_the_way', 'arrived', 'work_started', 'work_completed', 'correction_requested');
  v_count := jsonb_array_length(v_att);
  case p_kind
    when 'system' then raise exception 'system messages are written by Proximart' using errcode = '42501';
    when 'text' then
      if p_body is null or length(trim(p_body)) = 0 or v_count > 0 then
        raise exception 'text needs a body and no attachments' using errcode = '22023'; end if;
    when 'image' then
      if v_count not between 1 and 6 then raise exception '1 to 6 images allowed' using errcode = '22023'; end if;
    when 'voice', 'document' then
      if v_count <> 1 or p_body is not null then
        raise exception 'one attachment and no body allowed' using errcode = '22023'; end if;
    when 'product_card' then
      raise exception 'product cards are not available yet' using errcode = '0A000';
    when 'quote_card' then
      if not exists (select 1 from public.quotations q where q.id = (v_meta ->> 'quote_id')::uuid
        and (q.request_id = v_conv.request_id or q.id = v_booking.quotation_id)) then
        raise exception 'quote does not belong to this conversation' using errcode = '22023'; end if;
    when 'booking_card' then
      if not v_has_transaction or (v_meta ->> 'booking_id')::uuid is distinct from v_booking.id then
        raise exception 'booking does not belong to this conversation' using errcode = '22023'; end if;
    when 'location' then
      -- Area pin before a booking is active; an exact pin only inside an active booking.
      if v_meta ?| array['lat', 'lng'] then
        if not v_active or jsonb_typeof(v_meta -> 'lat') is distinct from 'number'
          or jsonb_typeof(v_meta -> 'lng') is distinct from 'number' then
          raise exception 'exact location is only shared inside an active booking' using errcode = '42501'; end if;
      elsif not exists (select 1 from public.areas a where a.id = (v_meta ->> 'area_id')::uuid and a.is_active) then
        raise exception 'location needs an area' using errcode = '22023';
      end if;
  end case;
  if p_kind not in ('image', 'voice', 'document') and v_count > 0 then
    raise exception 'this message kind takes no attachments' using errcode = '22023'; end if;

  -- Safety filter (PRD 14.4): warn the recipient, never block.
  v_meta := v_meta - 'safety_warning';
  if p_body is not null and (
    p_body ~* '(pay before (viewing|inspection)|send (it )?to my personal account|pay outside proximart|pay me directly)'
    or (not v_has_transaction and (p_body ~ '(\+?234|0)[789][01][0-9]{8}' or p_body ~ '(^|[^0-9])[0-9]{10}([^0-9]|$)'))) then
    v_meta := v_meta || jsonb_build_object('safety_warning', true);
  end if;

  insert into public.messages(conversation_id, sender_id, kind, body, metadata, client_id)
  values (p_conversation_id, v_uid, p_kind, nullif(p_body, ''), v_meta, p_client_id)
  returning * into v_row;
  v_pattern := '^' || p_conversation_id::text || '/' || v_uid::text ||
    '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{2,5}$';
  for v_item in select * from jsonb_array_elements(v_att) loop
    if coalesce(v_item ->> 'storage_path', '') !~ v_pattern or not exists (select 1 from storage.objects o
      where o.bucket_id = 'chat-attachments' and o.name = v_item ->> 'storage_path' and o.owner_id = v_uid::text) then
      raise exception 'attachment not uploaded to this conversation' using errcode = '22023'; end if;
    if (p_kind = 'image' and v_item ->> 'mime_type' not like 'image/%') or
      (p_kind = 'voice' and v_item ->> 'mime_type' not like 'audio/%') or
      (p_kind = 'document' and v_item ->> 'mime_type' <> 'application/pdf') then
      raise exception 'attachment type does not match message kind' using errcode = '22023'; end if;
    insert into public.message_attachments(message_id, conversation_id, storage_path, mime_type,
      size_bytes, duration_seconds)
    values (v_row.id, p_conversation_id, v_item ->> 'storage_path', v_item ->> 'mime_type',
      (v_item ->> 'size_bytes')::bigint, (v_item ->> 'duration_seconds')::integer);
  end loop;
  update public.conversations set last_message_at = v_row.created_at where id = p_conversation_id;
  if p_body is not null and p_body ~* '(pay before (viewing|inspection)|send (it )?to my personal account|pay outside proximart|pay me directly)' then
    perform app_private.raise_fraud_flag(v_uid, 'off_platform_payment_request', 'medium',
      'Chat message asked for payment outside Proximart', 'message', v_row.id);
  end if;
  for v_other in select user_id from public.conversation_members
    where conversation_id = p_conversation_id and user_id <> v_uid and left_at is null and not muted loop
    perform app_private.enqueue_service_notice(v_other, 'message.new', v_row.id);
  end loop;
  return v_row;
end;
$$;
revoke all on function public.send_message(uuid, public.message_kind, text, jsonb, uuid, jsonb) from public, anon;
grant execute on function public.send_message(uuid, public.message_kind, text, jsonb, uuid, jsonb) to authenticated;

-- Within 10 minutes, by the sender, and never while the conversation is linked to an
-- open case. The content is preserved for staff, not destroyed.
create function public.delete_message_for_everyone(p_message_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.messages%rowtype;
begin
  select * into v_row from public.messages where id = p_message_id for update;
  if not found then raise exception 'message not found' using errcode = 'P0002'; end if;
  if auth.uid() is null or v_row.sender_id is distinct from auth.uid() then
    raise exception 'only the sender can delete for everyone' using errcode = '42501'; end if;
  if v_row.deleted_for_everyone_at is not null then return p_message_id; end if;
  if v_row.created_at < now() - interval '10 minutes' then
    raise exception 'delete for everyone is only possible within 10 minutes' using errcode = '22023'; end if;
  if app_private.conversation_has_open_dispute(v_row.conversation_id) then
    raise exception 'messages linked to an open case are kept as evidence' using errcode = '42501'; end if;
  insert into public.message_deleted_content(message_id, conversation_id, body, metadata, deleted_by)
  values (v_row.id, v_row.conversation_id, v_row.body, v_row.metadata, auth.uid());
  update public.messages set body = null, metadata = '{}'::jsonb, deleted_for_everyone_at = now()
  where id = p_message_id;
  return p_message_id;
end;
$$;
revoke all on function public.delete_message_for_everyone(uuid) from public, anon;
grant execute on function public.delete_message_for_everyone(uuid) to authenticated;

-- Marks messages from others as read up to and including p_up_to_message_id.
-- With read receipts off, only the caller's own unread marker moves.
create function public.mark_conversation_read(p_conversation_id uuid, p_up_to_message_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_upto timestamptz; v_count integer := 0; v_receipts boolean;
begin
  if v_uid is null or not exists (select 1 from public.conversation_members where conversation_id = p_conversation_id
    and user_id = v_uid and left_at is null) then
    raise exception 'conversation member required' using errcode = '42501'; end if;
  select created_at into v_upto from public.messages where id = p_up_to_message_id
    and conversation_id = p_conversation_id;
  if v_upto is null then raise exception 'message not found' using errcode = 'P0002'; end if;
  select coalesce((select read_receipts from public.communication_preferences where user_id = v_uid), true)
  into v_receipts;
  if v_receipts then
    insert into public.message_reads(message_id, conversation_id, user_id)
    select m.id, m.conversation_id, v_uid from public.messages m
    where m.conversation_id = p_conversation_id and m.created_at <= v_upto
      and m.sender_id is distinct from v_uid and m.sender_id is not null
      and not exists (select 1 from public.message_reads r where r.message_id = m.id and r.user_id = v_uid)
    order by m.created_at desc limit 500
    on conflict (message_id, user_id) do nothing;
    get diagnostics v_count = row_count;
  end if;
  update public.conversation_members set last_read_at = greatest(coalesce(last_read_at, v_upto), v_upto)
  where conversation_id = p_conversation_id and user_id = v_uid;
  return v_count;
end;
$$;
revoke all on function public.mark_conversation_read(uuid, uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid, uuid) to authenticated;

create function public.report_message(p_message_id uuid, p_reason public.message_report_reason,
  p_details text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_conv uuid; v_id uuid;
begin
  select conversation_id into v_conv from public.messages where id = p_message_id;
  if v_conv is null then raise exception 'message not found' using errcode = 'P0002'; end if;
  if auth.uid() is null or not exists (select 1 from public.conversation_members
    where conversation_id = v_conv and user_id = auth.uid()) then
    raise exception 'conversation member required' using errcode = '42501'; end if;
  insert into public.message_reports(message_id, conversation_id, reporter_id, reason, details)
  values (p_message_id, v_conv, auth.uid(), p_reason, nullif(trim(coalesce(p_details, '')), ''))
  on conflict (message_id, reporter_id) do nothing returning id into v_id;
  if v_id is null then
    select id into v_id from public.message_reports where message_id = p_message_id and reporter_id = auth.uid();
  end if;
  return v_id;
end;
$$;
revoke all on function public.report_message(uuid, public.message_report_reason, text) from public, anon;
grant execute on function public.report_message(uuid, public.message_report_reason, text) to authenticated;
