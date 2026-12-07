-- Preserve quote limits across the Lagos month boundary and reject stale accepted offers.
create or replace function public.send_quote(p_request_id uuid,p_payload jsonb,p_idempotency_key text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_prof public.professional_profiles%rowtype;
  v_request public.service_requests%rowtype; v_existing public.quotations%rowtype;
  v_hash text; v_limit integer; v_used integer; v_recent integer; v_id uuid;
  v_item jsonb; v_n integer:=0; v_start timestamptz; v_end timestamptz;
  v_visit bigint; v_transport bigint; v_deposit smallint;
begin
  if v_uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if length(coalesce(p_idempotency_key,'')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode='22023'; end if;
  select * into v_prof from public.professional_profiles where owner_id=v_uid and status='active' and deleted_at is null;
  if not found then raise exception 'active professional required' using errcode='42501'; end if;
  v_hash:=encode(extensions.digest((jsonb_build_object('request_id',p_request_id,'payload',p_payload))::text,'sha256'),'hex');
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('quote:'||v_prof.id::text,0));
  select * into v_existing from public.quotations where professional_id=v_prof.id and idempotency_key=p_idempotency_key;
  if found then
    if v_existing.input_hash<>v_hash then raise exception 'idempotency key reused with different payload' using errcode='23505'; end if;
    return v_existing.id;
  end if;
  select * into v_request from public.service_requests where id=p_request_id for update;
  if not found or v_request.status not in ('open','quoted') or v_request.expires_at<=now() then
    raise exception 'request not open' using errcode='22023'; end if;
  if not exists(select 1 from public.request_invitations i where i.request_id=p_request_id
      and i.professional_id=v_prof.id and i.status='new') then
    raise exception 'invitation required' using errcode='42501'; end if;
  select coalesce((select e.limit_count from public.subscription_entitlements e
    where e.professional_id=v_prof.id and e.key='monthly_quote_limit'
      and e.period_start<=now() and e.period_end>now()
    order by e.period_start desc limit 1),5) into v_limit;
  select count(*) into v_used from public.quotations q where q.professional_id=v_prof.id
    and q.created_at>=(date_trunc('month',now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos') and q.created_at<(date_trunc('month',now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos')+interval '1 month';
  if v_used>=v_limit then raise exception 'monthly quote limit reached' using errcode='23514'; end if;
  select count(*) into v_recent from public.quotations q where q.professional_id=v_prof.id and q.created_at>now()-interval '1 hour';
  if v_recent>=5 then raise exception 'quote rate limit reached' using errcode='42900'; end if;
  v_start:=(p_payload->>'scheduled_start')::timestamptz;
  v_end:=(p_payload->>'scheduled_end')::timestamptz;
  v_visit:=coalesce((p_payload->>'visit_fee_kobo')::bigint,0);
  v_transport:=coalesce((p_payload->>'transport_fee_kobo')::bigint,0);
  v_deposit:=coalesce((p_payload->>'deposit_percent')::smallint,0);
  if v_start is null or v_end is null or v_end<=v_start or v_start<=now()
    or v_visit<0 or v_transport<0 or v_deposit not between 0 and 50
    or jsonb_typeof(p_payload->'items')<>'array'
    or jsonb_array_length(p_payload->'items') not between 1 and 20 then
    raise exception 'invalid quotation' using errcode='22023'; end if;
  insert into public.quotations(request_id,professional_id,message,materials_included,
    materials_excluded,visit_fee_kobo,transport_fee_kobo,proposed_window,
    correction_days,deposit_percent,payment_mode,idempotency_key,input_hash)
  values(p_request_id,v_prof.id,coalesce(p_payload->>'message',''),
    coalesce(p_payload->>'materials_included',''),coalesce(p_payload->>'materials_excluded',''),
    v_visit,v_transport,tstzrange(v_start,v_end,'[)'),
    coalesce((p_payload->>'correction_days')::smallint,0),v_deposit,
    coalesce((p_payload->>'payment_mode')::public.booking_payment_mode,'pay_on_completion'),
    p_idempotency_key,v_hash)
  returning id into v_id;
  for v_item in select value from jsonb_array_elements(p_payload->'items') loop
    insert into public.quotation_items(quotation_id,kind,label,quantity,unit_price_kobo,sort_order)
    values(v_id,v_item->>'kind',v_item->>'label',(v_item->>'quantity')::integer,
      (v_item->>'unit_price_kobo')::bigint,v_n);
    v_n:=v_n+1;
  end loop;
  if (select total_kobo from public.quotations where id=v_id)<=0 then
    raise exception 'quote total must be positive' using errcode='22023'; end if;
  update public.request_invitations set status='quoted' where request_id=p_request_id and professional_id=v_prof.id;
  insert into public.quotation_events(quotation_id,to_status,actor_id,reason)
  values(v_id,'sent',v_uid,'Professional sent quote');
  if v_request.status='open' then
    if not exists(select 1 from public.request_transitions where from_status='open'
      and to_status='quoted' and actor='system') then
      raise exception 'invalid request transition' using errcode='22023'; end if;
    update public.service_requests set status='quoted' where id=p_request_id;
    insert into public.request_events(request_id,from_status,to_status,actor_id,reason)
    values(p_request_id,'open','quoted',null,'First valid quote');
    perform app_private.enqueue_service_notice(v_request.customer_id,'request.quoted',p_request_id);
  end if;
  perform app_private.enqueue_service_notice(v_request.customer_id,'quote.sent',v_id);
  return v_id;
end;
$$;

create or replace function public.accept_quote(p_quote_id uuid,p_idempotency_key text) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_req public.service_requests%rowtype;
  v_quote public.quotations%rowtype; v_existing public.bookings%rowtype;
  v_request_id uuid; v_address uuid; v_owner uuid; v_prof_status public.professional_status; v_prof_deleted timestamptz; v_snapshot jsonb; v_id uuid; v_other record;
begin
  if v_uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if length(coalesce(p_idempotency_key,'')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode='22023'; end if;
  select request_id into v_request_id from public.quotations where id=p_quote_id;
  if v_request_id is null then raise exception 'quote not found' using errcode='P0002'; end if;
  select * into v_req from public.service_requests where id=v_request_id for update;
  if v_req.customer_id<>v_uid then raise exception 'request customer required' using errcode='42501'; end if;
  select * into v_existing from public.bookings where customer_id=v_uid and accept_idempotency_key=p_idempotency_key;
  if found then
    if v_existing.quotation_id<>p_quote_id then raise exception 'idempotency key reused for another quote' using errcode='23505'; end if;
    return v_existing.id;
  end if;
  select * into v_existing from public.bookings where request_id=v_req.id;
  if found then
    if v_existing.quotation_id=p_quote_id then return v_existing.id; end if;
    raise exception 'request already booked' using errcode='23505';
  end if;
  select * into v_quote from public.quotations where id=p_quote_id for update;
  if v_req.status not in ('open','quoted') or v_quote.status<>'sent' or v_quote.expires_at<=now()
    or v_req.expires_at<=now() or v_quote.request_id<>v_req.id then
    raise exception 'quote not available' using errcode='22023'; end if;
  select p.owner_id,p.status,p.deleted_at into v_owner,v_prof_status,v_prof_deleted
  from public.professional_profiles p where p.id=v_quote.professional_id;
  if v_prof_status<>'active' or v_prof_deleted is not null or v_quote.total_kobo<=0 then
    raise exception 'professional or quote no longer available' using errcode='22023'; end if;
  if app_private.is_blocked(v_owner,v_uid) then
    raise exception 'booking blocked between parties' using errcode='42501'; end if;
  if v_owner=v_uid then raise exception 'self booking denied' using errcode='42501'; end if;
  select rp.address_id into v_address from public.request_private rp
    join public.addresses a on a.id=rp.address_id
    where rp.request_id=v_req.id and a.owner_id=v_uid and a.deleted_at is null;
  if v_address is null then raise exception 'booking address unavailable' using errcode='22023'; end if;
  if not exists(select 1 from public.quotation_transitions where from_status='sent'
    and to_status='accepted' and actor='customer') or
    not exists(select 1 from public.request_transitions where from_status=v_req.status
      and to_status='selected' and actor='customer') then
    raise exception 'invalid acceptance transition' using errcode='22023'; end if;
  select jsonb_build_object('quote_id',v_quote.id,'message',v_quote.message,
    'visit_fee_kobo',v_quote.visit_fee_kobo,'transport_fee_kobo',v_quote.transport_fee_kobo,
    'total_kobo',v_quote.total_kobo,'deposit_kobo',v_quote.deposit_kobo,
    'payment_mode',v_quote.payment_mode,'items',coalesce(jsonb_agg(to_jsonb(i)
      - 'created_at' - 'updated_at') filter(where i.id is not null),'[]'::jsonb))
  into v_snapshot from public.quotation_items i where i.quotation_id=v_quote.id;
  insert into public.bookings(customer_id,professional_id,request_id,quotation_id,quote_snapshot,
    scheduled_window,address_id,payment_mode,amount_kobo,deposit_kobo,accept_idempotency_key)
  values(v_uid,v_quote.professional_id,v_req.id,v_quote.id,v_snapshot,
    v_quote.proposed_window,v_address,v_quote.payment_mode,v_quote.total_kobo,
    v_quote.deposit_kobo,p_idempotency_key) returning id into v_id;
  update public.quotations set status='accepted' where id=v_quote.id;
  insert into public.quotation_events(quotation_id,from_status,to_status,actor_id,reason)
  values(v_quote.id,'sent','accepted',v_uid,'Customer accepted quote');
  for v_other in select id,professional_id from public.quotations
    where request_id=v_req.id and id<>v_quote.id and status='sent' for update loop
    if not exists(select 1 from public.quotation_transitions where from_status='sent'
      and to_status='declined' and actor='system') then
      raise exception 'invalid other quote transition' using errcode='22023'; end if;
    update public.quotations set status='declined' where id=v_other.id;
    insert into public.quotation_events(quotation_id,from_status,to_status,actor_id,reason)
    values(v_other.id,'sent','declined',null,'Another quote was accepted');
    perform app_private.enqueue_service_notice(
      (select owner_id from public.professional_profiles where id=v_other.professional_id),
      'quote.declined',v_other.id);
  end loop;
  update public.service_requests set status='selected' where id=v_req.id;
  insert into public.request_events(request_id,from_status,to_status,actor_id,reason)
  values(v_req.id,v_req.status,'selected',v_uid,'Customer accepted quote');
  insert into public.booking_events(booking_id,to_status,actor_id,reason)
  values(v_id,'awaiting_provider',v_uid,'Quote accepted; booking created');
  perform app_private.enqueue_service_notice(v_owner,'booking.awaiting_provider',v_id);
  perform app_private.enqueue_service_notice(v_uid,'booking.awaiting_provider',v_id);
  return v_id;
end;
$$;
