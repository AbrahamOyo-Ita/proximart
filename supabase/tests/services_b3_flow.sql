begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at)
values
('a1000000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-customer@example.invalid','',now()),
('a1000000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-pro1@example.invalid','',now()),
('a1000000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-pro2@example.invalid','',now()),
('a1000000-0000-4000-8000-000000000004','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-pro3@example.invalid','',now()),
('a1000000-0000-4000-8000-000000000005','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-outsider@example.invalid','',now()),
('a1000000-0000-4000-8000-000000000006','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-resolution@example.invalid','',now()),
('a1000000-0000-4000-8000-000000000007','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-uninvited-pro@example.invalid','',now());
insert into public.staff_roles(user_id,role) values
('a1000000-0000-4000-8000-000000000006','resolution');
insert into public.addresses(id,owner_id,area_id,label,line,point) values
('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001',
 (select id from public.areas where slug='marian'),'Home','12 Test Street',
 extensions.st_setsrid(extensions.st_makepoint(8.341,4.968),4326)::extensions.geography);
insert into public.professional_profiles(id,owner_id,display_name,slug,city_id,base_area_id,
  status,starting_price_kobo,completed_jobs,created_at) values
('a3000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002','New Electrician One','b3-new-electrician-one',
 (select id from public.cities where slug='calabar'),(select id from public.areas where slug='marian'),'active',10000,0,now()),
('a3000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000003','New Electrician Two','b3-new-electrician-two',
 (select id from public.cities where slug='calabar'),(select id from public.areas where slug='marian'),'active',12000,0,now()),
('a3000000-0000-4000-8000-000000000003','a1000000-0000-4000-8000-000000000004','Experienced Electrician','b3-experienced-electrician',
 (select id from public.cities where slug='calabar'),(select id from public.areas where slug='marian'),'active',15000,20,now()-interval '90 days'),
('a3000000-0000-4000-8000-000000000004','a1000000-0000-4000-8000-000000000007','Uninvited Plumber','b3-uninvited-plumber',
 (select id from public.cities where slug='calabar'),(select id from public.areas where slug='marian'),'active',15000,0,now());
insert into public.professional_private(professional_id,base_point) values
('a3000000-0000-4000-8000-000000000001',extensions.st_setsrid(extensions.st_makepoint(8.342,4.969),4326)::extensions.geography),
('a3000000-0000-4000-8000-000000000002',extensions.st_setsrid(extensions.st_makepoint(8.343,4.970),4326)::extensions.geography),
('a3000000-0000-4000-8000-000000000003',extensions.st_setsrid(extensions.st_makepoint(8.344,4.971),4326)::extensions.geography);
insert into public.professional_categories(professional_id,category_id,is_primary)
select p.id,c.id,true from public.professional_profiles p cross join public.service_categories c
where p.id in ('a3000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000002',
  'a3000000-0000-4000-8000-000000000003') and c.slug='electrician';
insert into public.professional_categories(professional_id,category_id,is_primary)
select 'a3000000-0000-4000-8000-000000000004',id,true
from public.service_categories where slug='plumber';
insert into public.availability_rules(professional_id,weekday,start_local,end_local)
select p.id,d,'00:00','23:59' from public.professional_profiles p cross join generate_series(0,6) d
where p.id in ('a3000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000002',
  'a3000000-0000-4000-8000-000000000003');

select is((select count(*)::integer from public.service_categories),16,'service categories seeded');
select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relname in ('service_categories','professional_profiles','professional_private',
  'professional_categories','professional_services','service_packages','availability_rules',
  'availability_exceptions','portfolio_items','service_requests','request_private','request_images',
  'request_invitations','request_transitions','request_events','subscription_entitlements',
  'quotations','quotation_items','quotation_transitions','quotation_events','bookings',
  'booking_transitions','booking_events','service_disputes','booking_reviews') and c.relrowsecurity),25,
  'every B3 table has RLS');
select ok(not has_table_privilege('authenticated','public.quotations','INSERT'),'client cannot insert quote directly');
select ok(not has_table_privilege('authenticated','public.bookings','INSERT'),'client cannot insert booking directly');
select ok(not has_column_privilege('authenticated','public.professional_profiles','integrity_score','UPDATE'),
  'client cannot update integrity score');
select ok(not has_column_privilege('authenticated','public.professional_profiles','rating_avg','UPDATE'),
  'client cannot update rating');
select ok(not has_table_privilege('authenticated','public.booking_events','INSERT'),'client cannot forge booking event');

set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
select public.create_service_request(jsonb_build_object(
  'idempotency_key','b3-request-one','category_id',(select id from public.service_categories where slug='electrician'),
  'area_id',(select id from public.areas where slug='marian'),
  'address_id','a2000000-0000-4000-8000-000000000001',
  'description','Repair the main circuit and inspect the wiring in the kitchen.',
  'flexibility','flexible','budget_min_kobo',10000,'budget_max_kobo',50000));
select is((select count(*)::integer from public.service_requests),1,'customer owns request');
select is((select count(*)::integer from public.request_private),1,'customer reads own exact request point');
select is((select count(*)::integer from public.match_professionals(
  (select id from public.service_requests where idempotency_key='b3-request-one'))),3,
  'three matching professionals invited');
select is((select count(*)::integer from public.request_invitations),3,'matching created invitations');
select is((select count(*)::integer from public.match_professionals(
  (select id from public.service_requests where idempotency_key='b3-request-one')) where is_new_provider),2,
  'two new providers occupy guaranteed slots');
select ok((select bool_and(distance_km*2=round(distance_km*2)) from public.match_professionals(
  (select id from public.service_requests where idempotency_key='b3-request-one'))),
  'public matching distances round to half kilometres');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000002',true);
select is((select count(*)::integer from public.list_leads()),1,'invited professional sees own lead');
select is((select count(*)::integer from public.request_private),0,'professional cannot read request point');
select public.send_quote((select id from public.service_requests where idempotency_key='b3-request-one'),
  jsonb_build_object('message','I can repair this safely.',
    'scheduled_start',now()+interval '1 day','scheduled_end',now()+interval '1 day 2 hours',
    'visit_fee_kobo',1000,'transport_fee_kobo',500,'deposit_percent',25,
    'payment_mode','pay_on_completion','items',jsonb_build_array(jsonb_build_object(
      'kind','labour','label','Circuit repair','quantity',1,'unit_price_kobo',12000))),
  'b3-quote-one');
select is((select total_kobo from public.quotations where idempotency_key='b3-quote-one'),13500::bigint,
  'quote total computed from line and fees');
select is((select deposit_kobo from public.quotations where idempotency_key='b3-quote-one'),3375::bigint,
  'deposit computed from total');
select ok(not has_column_privilege('authenticated','public.quotations','total_kobo','UPDATE'),
  'customer cannot set total kobo');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
select is((select count(*)::integer from public.quotations),1,'customer sees quotes on own request');
select public.accept_quote((select id from public.quotations where idempotency_key='b3-quote-one'),'b3-accept-one');
select is((select count(*)::integer from public.bookings),1,'accepting quote creates one booking');
select is(public.accept_quote((select id from public.quotations where idempotency_key='b3-quote-one'),
  'b3-accept-one'),(select id from public.bookings where accept_idempotency_key='b3-accept-one'),
  'repeated acceptance returns the same booking');
select is((select count(*)::integer from public.bookings),1,'repeated acceptance creates no second booking');
select is((select count(*)::integer from public.booking_address(
  (select id from public.bookings where accept_idempotency_key='b3-accept-one'))),1,
  'customer can read booking address');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000002',true);
select is((select count(*)::integer from public.booking_address(
  (select id from public.bookings where accept_idempotency_key='b3-accept-one'))),1,
  'booked professional can read address');
select is((select count(*)::integer from public.addresses),0,'professional cannot read address table directly');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000003',true);
select is((select count(*)::integer from public.bookings),0,'other professional cannot read booking');
select is((select count(*)::integer from public.professional_private
  where professional_id='a3000000-0000-4000-8000-000000000001'),0,
  'other professional cannot read private base point');
select throws_ok($$select * from public.booking_address((select id from public.bookings where accept_idempotency_key='b3-accept-one'))$$,
  'P0002','booking not found','other professional cannot obtain booking address');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000007',true);
select is((select count(*)::integer from public.list_leads()),0,
  'professional cannot see another professional lead');
select is((select count(*)::integer from public.service_requests),0,
  'uninvited professional cannot read request');
reset role;

insert into public.subscription_entitlements(professional_id,key,limit_count,period_start,period_end)
values('a3000000-0000-4000-8000-000000000001','monthly_quote_limit',1,
  date_trunc('month',now()),date_trunc('month',now())+interval '1 month');
set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
select public.create_service_request(jsonb_build_object(
  'idempotency_key','b3-request-two','category_id',(select id from public.service_categories where slug='electrician'),
  'area_id',(select id from public.areas where slug='marian'),
  'address_id','a2000000-0000-4000-8000-000000000001',
  'description','Inspect the second circuit and repair the damaged outlet safely.',
  'flexibility','flexible','budget_min_kobo',10000,'budget_max_kobo',50000));
select is((select count(*)::integer from public.match_professionals(
  (select id from public.service_requests where idempotency_key='b3-request-two'))),3,
  'second request invites eligible professionals');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000002',true);
select throws_ok($$select public.send_quote(
  (select id from public.service_requests where idempotency_key='b3-request-two'),
  jsonb_build_object('scheduled_start',now()+interval '1 day',
    'scheduled_end',now()+interval '1 day 2 hours',
    'items',jsonb_build_array(jsonb_build_object('kind','labour','label','Outlet repair',
      'quantity',1,'unit_price_kobo',10000))), 'b3-quote-two')$$,
  '23514','monthly quote limit reached','monthly quote limit enforced');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
select public.create_service_request(jsonb_build_object(
  'idempotency_key','b3-request-three','category_id',(select id from public.service_categories where slug='electrician'),
  'area_id',(select id from public.areas where slug='marian'),
  'address_id','a2000000-0000-4000-8000-000000000001',
  'description','Repair another damaged outlet and inspect the kitchen circuit.',
  'flexibility','flexible','budget_min_kobo',10000,'budget_max_kobo',50000));
select is((select count(*)::integer from public.match_professionals(
  (select id from public.service_requests where idempotency_key='b3-request-three'))),3,
  'third request is matched');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000003',true);
select public.send_quote((select id from public.service_requests where idempotency_key='b3-request-three'),
  jsonb_build_object('scheduled_start',now()+interval '1 day',
    'scheduled_end',now()+interval '1 day 2 hours',
    'items',jsonb_build_array(jsonb_build_object('kind','labour','label','Outlet repair',
      'quantity',1,'unit_price_kobo',10000))), 'b3-quote-three');
reset role;
update public.professional_profiles set status='suspended'
where id='a3000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
select throws_ok($$select public.accept_quote(
  (select id from public.quotations where idempotency_key='b3-quote-three'),
  'b3-accept-three')$$,'22023','professional or quote no longer available',
  'suspended professional quote cannot be accepted');
reset role;
update public.professional_profiles set status='active'
where id='a3000000-0000-4000-8000-000000000002';
insert into public.blocked_users(blocker_id,blocked_id)
values('a1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
select throws_ok($$select public.accept_quote(
  (select id from public.quotations where idempotency_key='b3-quote-three'),
  'b3-accept-three')$$,'42501','booking blocked between parties',
  'blocked professional quote cannot be accepted');
reset role;

update public.bookings set closed_at=now()-interval '6 days'
where accept_idempotency_key='b3-accept-one';
set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000002',true);
select is((select count(*)::integer from public.booking_address(
  (select id from public.bookings where accept_idempotency_key='b3-accept-one'))),1,
  'professional sees address within seven days after closure');
reset role;
update public.bookings set closed_at=now()-interval '8 days'
where accept_idempotency_key='b3-accept-one';
set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000002',true);
select throws_ok($$select * from public.booking_address(
  (select id from public.bookings where accept_idempotency_key='b3-accept-one'))$$,
  '42501','address access denied','professional address access ends after seven days');
reset role;

select * from finish();
rollback;
