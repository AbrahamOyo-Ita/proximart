-- B5: Realtime Broadcast from the database for chat.
--
-- Channel naming: one private channel per conversation, topic `conversation:{conversation_id}`
-- (lower-case UUID). Clients join with `supabase.channel('conversation:<id>', { config: { private: true } })`.
-- Events: `INSERT` and `UPDATE` on messages (an update is an edit to delivery state or a
-- delete-for-everyone, which arrives with body null), and `INSERT` on message_reads.
-- Payloads are the row as members could already read it through RLS. Presence (typing
-- indicators) uses the same topic and is never stored.
--
-- Joining is authorised by RLS on realtime.messages below: only current members of the
-- conversation can receive broadcasts or send presence. The project's Realtime setting
-- "Allow public access" must be off so every channel is private.

create function app_private.can_use_conversation_topic(p_topic text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_topic is null or p_topic !~ '^conversation:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return app_private.is_conversation_member(substr(p_topic, 14)::uuid);
end;
$$;
revoke all on function app_private.can_use_conversation_topic(text) from public, anon;
grant execute on function app_private.can_use_conversation_topic(text) to authenticated;

create function app_private.broadcast_message_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.broadcast_changes(
    'conversation:' || new.conversation_id::text, tg_op, tg_op, tg_table_name, tg_table_schema, new, old);
  return null;
end;
$$;
revoke all on function app_private.broadcast_message_change() from public, anon, authenticated;

create trigger messages_broadcast after insert or update on public.messages
for each row execute function app_private.broadcast_message_change();
create trigger message_reads_broadcast after insert on public.message_reads
for each row execute function app_private.broadcast_message_change();

create policy conversation_members_receive on realtime.messages for select to authenticated
using (realtime.messages.extension in ('broadcast', 'presence')
  and app_private.can_use_conversation_topic((select realtime.topic())));
create policy conversation_members_presence on realtime.messages for insert to authenticated
with check (realtime.messages.extension = 'presence'
  and app_private.can_use_conversation_topic((select realtime.topic())));
