alter table public.service_disputes
  add column assigned_to uuid references public.profiles(id) on delete restrict;
create index service_disputes_assigned_open on public.service_disputes(assigned_to,status)
where status='open';

create function app_private.can_access_case(p_case_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin') or
    exists(select 1 from public.service_disputes d where d.id=p_case_id
      and d.assigned_to=(select auth.uid()) and d.status='open'
      and app_private.has_staff_role('resolution'));
$$;
revoke all on function app_private.can_access_case(uuid) from public,anon;
grant execute on function app_private.can_access_case(uuid) to authenticated;

create function public.assign_service_dispute(p_case_id uuid,p_assignee uuid,p_reason text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_before jsonb; v_after jsonb;
begin
  if auth.role()<>'service_role' and not (app_private.has_staff_role('admin') or
    app_private.has_staff_role('super_admin')) then
    raise exception 'admin or service role required' using errcode='42501'; end if;
  if length(trim(coalesce(p_reason,'')))<10 then raise exception 'audit reason required' using errcode='22023'; end if;
  if not exists(select 1 from public.staff_roles where user_id=p_assignee
    and role='resolution' and revoked_at is null) then
    raise exception 'active resolution officer required' using errcode='22023'; end if;
  select to_jsonb(d) into v_before from public.service_disputes d where d.id=p_case_id
    and d.status='open' for update;
  if v_before is null then raise exception 'open case not found' using errcode='P0002'; end if;
  update public.service_disputes set assigned_to=p_assignee where id=p_case_id;
  select to_jsonb(d) into v_after from public.service_disputes d where d.id=p_case_id;
  perform public.log_audit('service_dispute.assign','service_disputes',p_case_id,v_before,v_after,p_reason);
  perform app_private.enqueue_service_notice(p_assignee,'service_dispute.assigned',p_case_id);
  return p_case_id;
end;
$$;
revoke all on function public.assign_service_dispute(uuid,uuid,text) from public,anon;
grant execute on function public.assign_service_dispute(uuid,uuid,text) to authenticated,service_role;

create function public.read_service_dispute(p_case_id uuid,p_reason text)
returns setof public.service_disputes
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not app_private.can_access_case(p_case_id) then
    raise exception 'case access denied' using errcode='42501'; end if;
  if length(trim(coalesce(p_reason,'')))<10 then raise exception 'audit reason required' using errcode='22023'; end if;
  perform public.log_audit('service_dispute.read','service_disputes',p_case_id,null,null,p_reason);
  return query select d.* from public.service_disputes d where d.id=p_case_id;
end;
$$;
revoke all on function public.read_service_dispute(uuid,text) from public,anon;
grant execute on function public.read_service_dispute(uuid,text) to authenticated;

-- Resolution is limited to the assigned case officer.
create or replace function public.booking_transition(p_booking_id uuid,p_to public.booking_status,
  p_reason text,p_metadata jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_row public.bookings%rowtype; v_owner uuid; v_actor public.service_actor;
  v_event_id uuid; v_request public.service_requests%rowtype; v_request_to public.request_status;
  v_after jsonb;
begin
  select * into v_row from public.bookings where id=p_booking_id for update;
  if not found then raise exception 'booking not found' using errcode='P0002'; end if;
  select owner_id into v_owner from public.professional_profiles where id=v_row.professional_id;
  if auth.uid()=v_row.customer_id then v_actor:='customer';
  elsif auth.uid()=v_owner then v_actor:='professional';
  elsif auth.uid() is not null and app_private.has_staff_role('resolution') then v_actor:='resolution';
  elsif auth.role()='service_role' or session_user='postgres' then v_actor:='system';
  else raise exception 'booking party or system required' using errcode='42501'; end if;
  if not exists(select 1 from public.booking_transitions t where t.from_status=v_row.status
    and t.to_status=p_to and t.actor=v_actor) then
    raise exception 'invalid booking transition' using errcode='22023'; end if;
  if p_metadata is null or jsonb_typeof(p_metadata)<>'object' or length(p_metadata::text)>4000 then
    raise exception 'invalid event metadata' using errcode='22023'; end if;
  if p_to='confirmed' and v_row.payment_mode<>'pay_on_completion' and v_row.payment_state<>'paid' then
    raise exception 'verified payment required' using errcode='42501'; end if;
  if p_to='cancelled' and v_row.payment_state='paid' then
    raise exception 'refund workflow required before cancellation' using errcode='42501'; end if;
  if p_to='no_show' and upper(v_row.scheduled_window)+interval '30 minutes'>now() then
    raise exception 'no-show grace period not elapsed' using errcode='22023'; end if;
  if p_to='customer_confirmed' and v_actor='system' and
    (v_row.work_completed_at is null or v_row.work_completed_at>now()-interval '72 hours') then
    raise exception 'auto-confirm window not elapsed' using errcode='22023'; end if;
  if p_to='disputed' and length(trim(coalesce(p_reason,'')))<10 then
    raise exception 'dispute reason required' using errcode='22023'; end if;
  if p_to='resolved' and not app_private.can_access_case(
    (select id from public.service_disputes where booking_id=p_booking_id)) then
    raise exception 'assigned case required' using errcode='42501'; end if;
  if p_to='resolved' and length(trim(coalesce(p_reason,'')))<10 then
    raise exception 'resolution reason required' using errcode='22023'; end if;
  if p_to='reviewed' and not exists(select 1 from public.booking_reviews where booking_id=p_booking_id
    and reviewer_id=v_row.customer_id) then
    raise exception 'verified review required' using errcode='22023'; end if;
  update public.bookings set status=p_to,
    work_completed_at=case when p_to='work_completed' then now() else work_completed_at end,
    closed_at=case when p_to in ('customer_confirmed','cancelled','resolved') then now() else closed_at end
  where id=p_booking_id;
  insert into public.booking_events(booking_id,from_status,to_status,actor_id,reason,metadata)
  values(p_booking_id,v_row.status,p_to,auth.uid(),p_reason,p_metadata) returning id into v_event_id;
  if p_to='disputed' then
    insert into public.service_disputes(booking_id,opened_by,reason)
    values(p_booking_id,auth.uid(),p_reason);
  elsif p_to='resolved' then
    update public.service_disputes set status='resolved',decided_by=auth.uid(),decided_at=now()
    where booking_id=p_booking_id and status='open';
    if not found then raise exception 'open dispute required' using errcode='22023'; end if;
    select to_jsonb(b) into v_after from public.bookings b where b.id=p_booking_id;
    perform public.log_audit('booking.resolve','bookings',p_booking_id,to_jsonb(v_row),v_after,p_reason);
  end if;
  if p_to in ('confirmed','work_started','customer_confirmed','cancelled','disputed','resolved') then
    v_request_to:=case p_to when 'confirmed' then 'booked'::public.request_status
      when 'work_started' then 'in_progress'::public.request_status
      when 'customer_confirmed' then 'completed'::public.request_status
      when 'cancelled' then 'cancelled'::public.request_status
      when 'disputed' then 'disputed'::public.request_status
      else 'resolved'::public.request_status end;
    select * into v_request from public.service_requests where id=v_row.request_id for update;
    if not exists(select 1 from public.request_transitions t where t.from_status=v_request.status
      and t.to_status=v_request_to and t.actor=case when p_to='work_started' then 'professional'::public.service_actor
        when p_to in ('customer_confirmed','cancelled','disputed','resolved') then v_actor
        else 'system'::public.service_actor end) then
      raise exception 'invalid linked request transition' using errcode='22023'; end if;
    update public.service_requests set status=v_request_to where id=v_request.id;
    insert into public.request_events(request_id,from_status,to_status,actor_id,reason)
    values(v_request.id,v_request.status,v_request_to,auth.uid(),'Linked booking state');
  end if;
  perform app_private.enqueue_service_notice(v_row.customer_id,'booking.'||p_to::text,p_booking_id);
  perform app_private.enqueue_service_notice(v_owner,'booking.'||p_to::text,p_booking_id);
  return v_event_id;
end;
$$;
