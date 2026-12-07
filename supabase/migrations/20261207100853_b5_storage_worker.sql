-- B5: the storage worker that physically removes files queued on `storage_deletions`.
-- Supabase blocks deletes on storage.objects from SQL, so retention jobs queue
-- {bucket, path, reason, source_id}. The `storage-deletions` Edge Function claims a batch,
-- deletes through the Storage API and acknowledges each message. A failed delete is
-- retried when the message becomes visible again; after 10 attempts it is archived
-- (pgmq.a_storage_deletions) for a person to look at.
--
-- Scheduling: pg_cron calls the function through pg_net every 10 minutes, but only when
-- the queue has messages. The URL and shared secret come from Vault secrets
-- `proximart_project_url` and `proximart_storage_worker_secret`; without them the job
-- does nothing. The same secret is the function's STORAGE_WORKER_SECRET. No secret is in
-- this repository.

create extension if not exists pg_net with schema extensions;

create function public.claim_storage_deletions(p_batch integer default 50)
returns table (msg_id bigint, bucket text, path text)
language plpgsql security definer set search_path = '' as $$
declare v_msg record;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  for v_msg in select * from pgmq.read('storage_deletions', 300, least(greatest(coalesce(p_batch, 50), 1), 100)) loop
    if v_msg.read_ct > 10 or v_msg.message ->> 'bucket' is null or v_msg.message ->> 'path' is null then
      perform pgmq.archive('storage_deletions', v_msg.msg_id);
      continue;
    end if;
    msg_id := v_msg.msg_id; bucket := v_msg.message ->> 'bucket'; path := v_msg.message ->> 'path';
    return next;
  end loop;
end;
$$;
revoke all on function public.claim_storage_deletions(integer) from public, anon, authenticated;
grant execute on function public.claim_storage_deletions(integer) to service_role;

create function public.ack_storage_deletion(p_msg_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  return pgmq.delete('storage_deletions', p_msg_id);
end;
$$;
revoke all on function public.ack_storage_deletion(bigint) from public, anon, authenticated;
grant execute on function public.ack_storage_deletion(bigint) to service_role;

create function app_private.invoke_storage_worker() returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_secret text;
begin
  if not exists (select 1 from pgmq.q_storage_deletions where vt <= now()) then return null; end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'proximart_project_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'proximart_storage_worker_secret';
  if v_url is null or v_secret is null then return null; end if;
  return net.http_post(url := rtrim(v_url, '/') || '/functions/v1/storage-deletions',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-worker-secret', v_secret),
    body := '{}'::jsonb, timeout_milliseconds := 30000);
end;
$$;
revoke all on function app_private.invoke_storage_worker() from public, anon, authenticated;

select cron.schedule('proximart-storage-worker', '*/10 * * * *', 'select app_private.invoke_storage_worker()');
