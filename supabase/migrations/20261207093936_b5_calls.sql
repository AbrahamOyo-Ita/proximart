-- B5: voice call metadata. Audio is never stored. The LiveKit Edge Function checks
-- can_call, creates the room, and records the call through the service-role functions.

create type public.call_status as enum ('ringing', 'completed', 'missed', 'declined', 'failed');

create table public.calls (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  caller_id uuid not null references public.profiles(id) on delete restrict,
  receiver_id uuid not null references public.profiles(id) on delete restrict,
  context_type public.conversation_context not null,
  context_id uuid not null,
  status public.call_status not null default 'ringing',
  started_at timestamptz,
  ended_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds between 0 and 14400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calls_distinct_parties check (caller_id <> receiver_id),
  constraint calls_times check (ended_at is null or started_at is null or ended_at >= started_at),
  constraint calls_completed_fields check (status <> 'completed' or
    (started_at is not null and ended_at is not null and duration_seconds is not null))
);
create index calls_receiver on public.calls(receiver_id, status, created_at desc);
create index calls_caller on public.calls(caller_id, created_at desc);
create index calls_conversation on public.calls(conversation_id, created_at desc);
create trigger calls_updated_at before update on public.calls
for each row execute function public.set_updated_at();
alter table public.calls enable row level security;
create policy calls_party_read on public.calls for select to authenticated
using ((select auth.uid()) in (caller_id, receiver_id));
revoke all on public.calls from anon, authenticated;
grant select on public.calls to authenticated;

-- PRD 14.6: services may call from booking confirmation until 7 days after completion.
-- Orders, rentals and spaces follow the same shape when those tables land; until then
-- their conversations cannot call. Calls also need the live_calling flag, both sides
-- allowing calls, and no block in either direction.
create function app_private.call_allowed(p_conversation_id uuid, p_caller uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_other uuid; v_booking public.bookings%rowtype;
begin
  if p_caller is null or not coalesce((select enabled from public.feature_flags
    where key = 'live_calling' and city_id is null), false) then
    return false; end if;
  if not exists (select 1 from public.conversation_members where conversation_id = p_conversation_id
    and user_id = p_caller and left_at is null) then
    return false; end if;
  select user_id into v_other from public.conversation_members
  where conversation_id = p_conversation_id and user_id <> p_caller and left_at is null;
  if v_other is null or app_private.is_blocked(p_caller, v_other) then return false; end if;
  if not coalesce((select allow_calls from public.communication_preferences where user_id = p_caller), true)
    or not coalesce((select allow_calls from public.communication_preferences where user_id = v_other), true) then
    return false; end if;
  select * into v_booking from public.bookings
  where id = app_private.conversation_booking(p_conversation_id) and deleted_at is null;
  if not found then return false; end if;
  return v_booking.status in ('confirmed', 'on_the_way', 'arrived', 'work_started',
      'work_completed', 'correction_requested', 'disputed')
    or (v_booking.status in ('customer_confirmed', 'reviewed', 'resolved')
      and v_booking.closed_at > now() - interval '7 days');
end;
$$;
revoke all on function app_private.call_allowed(uuid, uuid) from public, anon, authenticated;

create function public.can_call(p_conversation_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.call_allowed(p_conversation_id, (select auth.uid()));
$$;
revoke all on function public.can_call(uuid) from public, anon;
grant execute on function public.can_call(uuid) to authenticated;

-- Service role only: the Edge Function has verified the caller's JWT.
create function public.open_call(p_conversation_id uuid, p_caller_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_conv public.conversations%rowtype; v_receiver uuid; v_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  if not app_private.call_allowed(p_conversation_id, p_caller_id) then
    raise exception 'call not allowed for this conversation' using errcode = '42501'; end if;
  select * into v_conv from public.conversations where id = p_conversation_id;
  select user_id into v_receiver from public.conversation_members
  where conversation_id = p_conversation_id and user_id <> p_caller_id and left_at is null;
  insert into public.calls(conversation_id, caller_id, receiver_id, context_type, context_id)
  values (p_conversation_id, p_caller_id, v_receiver, v_conv.context_type, v_conv.context_id)
  returning id into v_id;
  perform app_private.enqueue_service_notice(v_receiver, 'call.incoming', v_id);
  return v_id;
end;
$$;
revoke all on function public.open_call(uuid, uuid) from public, anon, authenticated;
grant execute on function public.open_call(uuid, uuid) to service_role;

create function public.close_call(p_call_id uuid, p_status public.call_status,
  p_started_at timestamptz, p_ended_at timestamptz) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.calls%rowtype;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  select * into v_row from public.calls where id = p_call_id for update;
  if not found then raise exception 'call not found' using errcode = 'P0002'; end if;
  if v_row.status <> 'ringing' then return p_call_id; end if;
  if p_status = 'ringing' then raise exception 'final status required' using errcode = '22023'; end if;
  update public.calls set status = p_status, started_at = p_started_at, ended_at = p_ended_at,
    duration_seconds = case when p_started_at is not null and p_ended_at is not null
      then extract(epoch from p_ended_at - p_started_at)::integer end
  where id = p_call_id;
  if p_status = 'missed' then
    insert into public.messages(conversation_id, sender_id, kind, body, metadata)
    values (v_row.conversation_id, null, 'system', 'Missed call',
      jsonb_build_object('event', 'missed_call', 'call_id', p_call_id, 'caller_id', v_row.caller_id));
  end if;
  return p_call_id;
end;
$$;
revoke all on function public.close_call(uuid, public.call_status, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.close_call(uuid, public.call_status, timestamptz, timestamptz) to service_role;
