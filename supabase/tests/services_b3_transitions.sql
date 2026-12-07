begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at)
values
('b1000000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-matrix-customer@example.invalid','',now()),
('b1000000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-matrix-pro@example.invalid','',now()),
('b1000000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-matrix-resolution@example.invalid','',now()),
('b1000000-0000-4000-8000-000000000004','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-matrix-admin@example.invalid','',now());
insert into public.staff_roles(user_id,role) values('b1000000-0000-4000-8000-000000000003','resolution');
insert into public.staff_roles(user_id,role) values('b1000000-0000-4000-8000-000000000004','admin');
insert into public.addresses(id,owner_id,area_id,label,line) values
('b2000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001',
 (select id from public.areas where slug='marian'),'Home','12 Matrix Street');
insert into public.professional_profiles(id,owner_id,display_name,slug,city_id,base_area_id,status)
values('b3000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000002',
 'Matrix Professional','b3-matrix-pro',(select id from public.cities where slug='calabar'),
 (select id from public.areas where slug='marian'),'active');
insert into public.service_requests(id,customer_id,category_id,description,area_id,status,idempotency_key,input_hash)
values('b4000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001',
 (select id from public.service_categories where slug='electrician'),
 'Repair the main circuit and inspect all the kitchen wiring.',
 (select id from public.areas where slug='marian'),'selected','b3-matrix-request','fixture');
insert into public.quotations(id,request_id,professional_id,proposed_window,status,
  total_kobo,idempotency_key,input_hash)
values('b5000000-0000-4000-8000-000000000001','b4000000-0000-4000-8000-000000000001',
 'b3000000-0000-4000-8000-000000000001',tstzrange(now()+interval '1 day',now()+interval '1 day 2 hours','[)'),
 'accepted',10000,'b3-matrix-quote','fixture');
insert into public.bookings(id,customer_id,professional_id,request_id,quotation_id,quote_snapshot,
  scheduled_window,address_id,payment_mode,amount_kobo,deposit_kobo,accept_idempotency_key)
values('b6000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001',
 'b3000000-0000-4000-8000-000000000001','b4000000-0000-4000-8000-000000000001',
 'b5000000-0000-4000-8000-000000000001','{}'::jsonb,
 tstzrange(now()-interval '2 days',now()-interval '1 day','[)'),
 'b2000000-0000-4000-8000-000000000001','pay_on_completion',10000,0,'b3-matrix-accept');
insert into public.booking_reviews(booking_id,reviewer_id,rating)
values('b6000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001',5);

create function pg_temp.try_b3_transition(p_from public.booking_status,
  p_to public.booking_status,p_actor public.service_actor) returns boolean
language plpgsql as $$
declare v_request_status public.request_status; v_user_id text;
begin
  v_request_status:=case p_from
    when 'awaiting_provider' then 'selected'::public.request_status
    when 'confirmed' then 'booked'::public.request_status
    when 'on_the_way' then 'booked'::public.request_status
    when 'arrived' then 'booked'::public.request_status
    when 'work_started' then 'in_progress'::public.request_status
    when 'work_completed' then 'in_progress'::public.request_status
    when 'correction_requested' then 'in_progress'::public.request_status
    when 'customer_confirmed' then 'completed'::public.request_status
    when 'reviewed' then 'completed'::public.request_status
    when 'cancelled' then 'cancelled'::public.request_status
    when 'no_show' then 'booked'::public.request_status
    when 'disputed' then 'disputed'::public.request_status
    else 'resolved'::public.request_status end;
  update public.bookings set status=p_from,payment_state='unpaid',closed_at=null,
    work_completed_at=now()-interval '80 hours' where id='b6000000-0000-4000-8000-000000000001';
  update public.service_requests set status=v_request_status
    where id='b4000000-0000-4000-8000-000000000001';
  delete from public.service_disputes where booking_id='b6000000-0000-4000-8000-000000000001';
  if p_from='disputed' then
    insert into public.service_disputes(booking_id,opened_by,reason,assigned_to)
    values('b6000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001',
      'Matrix dispute reason','b1000000-0000-4000-8000-000000000003');
  end if;
  v_user_id:=case p_actor when 'customer' then 'b1000000-0000-4000-8000-000000000001'
    when 'professional' then 'b1000000-0000-4000-8000-000000000002'
    when 'resolution' then 'b1000000-0000-4000-8000-000000000003' else '' end;
  perform set_config('request.jwt.claim.sub',v_user_id,true);
  begin
    perform public.booking_transition('b6000000-0000-4000-8000-000000000001',
      p_to,'Matrix transition reason','{}'::jsonb);
    return true;
  exception when others then
    return false;
  end;
end;
$$;

select is((select count(*)::integer from public.booking_transitions),23,'PRD allowed edges recorded');
select ok(not has_table_privilege('authenticated','public.bookings','UPDATE'),'clients cannot update booking state');
select ok(not has_table_privilege('authenticated','public.booking_events','UPDATE'),'clients cannot mutate booking events');
select ok(not has_table_privilege('authenticated','public.booking_events','DELETE'),'clients cannot delete booking events');

select ok(pg_temp.try_b3_transition(t.from_status,t.to_status,t.actor),
  'allowed: '||t.from_status::text||' -> '||t.to_status::text||' by '||t.actor::text)
from public.booking_transitions t order by t.id;

with all_combinations as (
  select f.s as from_status,t.s as to_status,a.a as actor
  from unnest(enum_range(null::public.booking_status)) f(s)
  cross join unnest(enum_range(null::public.booking_status)) t(s)
  cross join unnest(enum_range(null::public.service_actor)) a(a)
)
select ok(not pg_temp.try_b3_transition(c.from_status,c.to_status,c.actor),
  'rejected: '||c.from_status::text||' -> '||c.to_status::text||' by '||c.actor::text)
from all_combinations c where not exists(select 1 from public.booking_transitions t
  where t.from_status=c.from_status and t.to_status=c.to_status and t.actor=c.actor)
order by c.from_status,c.to_status,c.actor;

select set_config('request.jwt.claim.sub','',true);
update public.bookings set status='work_completed',work_completed_at=now()-interval '73 hours',
  closed_at=null where id='b6000000-0000-4000-8000-000000000001';
update public.service_requests set status='in_progress'
where id='b4000000-0000-4000-8000-000000000001';
select is(public.auto_confirm_bookings(),1,'cron confirms completed work after 72 hours');
select is((select status from public.bookings where id='b6000000-0000-4000-8000-000000000001'),
  'customer_confirmed'::public.booking_status,'auto-confirm advances booking');
select is((select status from public.service_requests where id='b4000000-0000-4000-8000-000000000001'),
  'completed'::public.request_status,'auto-confirm advances linked request');
update public.quotations set status='sent',expires_at=now()-interval '1 hour'
where id='b5000000-0000-4000-8000-000000000001';
update public.service_requests set status='open',expires_at=now()-interval '1 hour'
where id='b4000000-0000-4000-8000-000000000001';
select is(public.expire_requests_and_quotes(),2,'cron expires one quote and one request');
select is((select status from public.quotations where id='b5000000-0000-4000-8000-000000000001'),
  'expired'::public.quotation_status,'quote expired with state function');
select is((select status from public.service_requests where id='b4000000-0000-4000-8000-000000000001'),
  'expired'::public.request_status,'request expired with state function');

update public.bookings set status='disputed',closed_at=null
where id='b6000000-0000-4000-8000-000000000001';
update public.service_requests set status='disputed'
where id='b4000000-0000-4000-8000-000000000001';
delete from public.service_disputes where booking_id='b6000000-0000-4000-8000-000000000001';
insert into public.service_disputes(id,booking_id,opened_by,reason) values
('b7000000-0000-4000-8000-000000000001','b6000000-0000-4000-8000-000000000001',
 'b1000000-0000-4000-8000-000000000001','Customer disputes incomplete work');
set local role authenticated;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000003',true);
select ok(not app_private.can_access_case('b7000000-0000-4000-8000-000000000001'),
  'unassigned Resolution Officer cannot access case');
select throws_ok($$select public.booking_transition('b6000000-0000-4000-8000-000000000001',
  'resolved','Resolution test reason','{}'::jsonb)$$,
  '42501','assigned case required','unassigned officer cannot resolve');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000004',true);
select is(public.assign_service_dispute('b7000000-0000-4000-8000-000000000001',
  'b1000000-0000-4000-8000-000000000003','Assign for matrix test'),
  'b7000000-0000-4000-8000-000000000001'::uuid,'admin assigns case through audited RPC');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000003',true);
select ok(app_private.can_access_case('b7000000-0000-4000-8000-000000000001'),
  'assigned Resolution Officer can access case');
select is((select count(*)::integer from public.read_service_dispute(
  'b7000000-0000-4000-8000-000000000001','Read assigned matrix case')),1,
  'assigned case read succeeds');
select lives_ok($$select public.booking_transition('b6000000-0000-4000-8000-000000000001',
  'resolved','Resolution test reason','{}'::jsonb)$$,'assigned officer resolves booking');
reset role;
select is((select count(*)::integer from public.audit_logs where action in
  ('service_dispute.assign','service_dispute.read','booking.resolve')),4,
  'case assignment, read, and resolution were audited');

select * from finish();
rollback;
