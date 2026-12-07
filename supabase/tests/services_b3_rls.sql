begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at)
values
('c1000000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-rls-owner@example.invalid','',now()),
('c1000000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-rls-other@example.invalid','',now()),
('c1000000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b3-rls-staff@example.invalid','',now());
insert into public.staff_roles(user_id,role) values('c1000000-0000-4000-8000-000000000003','admin');
insert into public.professional_profiles(id,owner_id,display_name,slug,city_id,base_area_id,
  status,plan) values
('c2000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000001',
 'RLS Electrician','b3-rls-electrician',(select id from public.cities where slug='calabar'),
 (select id from public.areas where slug='marian'),'active','pro'),
('c2000000-0000-4000-8000-000000000002','c1000000-0000-4000-8000-000000000002',
 'RLS Draft','b3-rls-draft',(select id from public.cities where slug='calabar'),
 (select id from public.areas where slug='marian'),'draft','free');
insert into public.professional_private(professional_id,base_point,phone) values
('c2000000-0000-4000-8000-000000000001',
 extensions.st_setsrid(extensions.st_makepoint(8.341,4.968),4326)::extensions.geography,
 '+2348012345678');
insert into public.professional_categories(professional_id,category_id,is_primary)
select 'c2000000-0000-4000-8000-000000000001',c.id,c.slug='electrician'
from public.service_categories c where c.slug in ('electrician','plumber','carpenter');
insert into public.professional_services(professional_id,name,price_kobo,pricing_type)
values('c2000000-0000-4000-8000-000000000001','Wiring inspection',10000,'job');
insert into public.service_packages(professional_id,name,price_kobo)
values('c2000000-0000-4000-8000-000000000001','Full inspection',25000);
insert into public.availability_rules(professional_id,weekday,start_local,end_local)
values('c2000000-0000-4000-8000-000000000001',1,'09:00','17:00');
insert into public.availability_exceptions(professional_id,slot,available)
values('c2000000-0000-4000-8000-000000000001',
  tstzrange(now()+interval '1 day',now()+interval '2 days','[)'),false);
insert into public.portfolio_items(professional_id,storage_path,caption)
values('c2000000-0000-4000-8000-000000000001','professionals/c1000000-0000-4000-8000-000000000001/b3-test.jpg','Wiring job');

select ok(not has_table_privilege('authenticated','public.request_private','INSERT'),'request point has no client insert');
select ok(not has_table_privilege('authenticated','public.request_invitations','INSERT'),'client cannot self-invite');
select ok(not has_table_privilege('authenticated','public.quotation_items','INSERT'),'client cannot add money lines directly');
select ok(not has_table_privilege('authenticated','public.subscription_entitlements','UPDATE'),'client cannot change quote limit');
select ok(not has_table_privilege('authenticated','public.service_disputes','INSERT'),'client cannot invent case');
select ok(not has_table_privilege('authenticated','public.booking_reviews','INSERT'),'client cannot forge review');
select ok(not has_table_privilege('authenticated','public.professional_profiles','UPDATE'),'full profile update denied');
select ok(not has_column_privilege('authenticated','public.professional_profiles','status','UPDATE'),'status update denied');
select ok(not has_column_privilege('authenticated','public.professional_profiles','plan','UPDATE'),'plan update denied');
select ok(not has_table_privilege('authenticated','public.request_events','INSERT'),'request event insert denied');
select ok(not has_table_privilege('authenticated','public.quotation_events','INSERT'),'quote event insert denied');
select ok(not has_table_privilege('authenticated','public.booking_events','INSERT'),'booking event insert denied');

set local role anon;
select is((select count(*)::integer from public.service_categories),16,'anon reads active categories');
select is((select count(*)::integer from public.professional_profiles),1,'anon reads active professional only');
select is((select count(*)::integer from public.professional_categories),3,'anon reads active category links');
select is((select count(*)::integer from public.professional_services),1,'anon reads active service');
select is((select count(*)::integer from public.service_packages),1,'anon reads active package');
select is((select count(*)::integer from public.availability_rules),1,'anon reads active availability rule');
select is((select count(*)::integer from public.availability_exceptions),1,'anon reads active availability exception');
select is((select count(*)::integer from public.portfolio_items),1,'anon reads active portfolio');
select ok(not has_table_privilege('anon','public.professional_private','SELECT'),'anon cannot read private professional point');
select ok(not has_table_privilege('anon','public.service_requests','SELECT'),'anon cannot read requests');
select ok(not has_table_privilege('anon','public.quotations','SELECT'),'anon cannot read quotes');
select ok(not has_table_privilege('anon','public.bookings','SELECT'),'anon cannot read bookings');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000001',true);
select is((select count(*)::integer from public.professional_private),1,'owner reads private professional row');
select lives_ok($$update public.professional_profiles set bio='Updated by owner'
  where id='c2000000-0000-4000-8000-000000000001'$$,'owner updates safe profile field');
select throws_ok($$insert into public.professional_categories(professional_id,category_id)
  values ('c2000000-0000-4000-8000-000000000001',
    (select id from public.service_categories where slug='cleaner'))$$,
  '23514','maximum three categories','fourth category rejected');
select is((select count(*)::integer from public.professional_categories),3,'owner retains three categories');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000002',true);
select is((select count(*)::integer from public.professional_private),0,'other user cannot read private professional point');
select is((select count(*)::integer from public.professional_profiles),2,'other user sees public profile and own draft');
select is((select count(*)::integer from public.professional_services),1,'other user sees public service');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000003',true);
select is((select count(*)::integer from public.professional_private),0,'staff cannot bypass private RLS directly');
select is((select count(*)::integer from public.read_professional_private(
  'c2000000-0000-4000-8000-000000000001','Verification case review')),1,
  'authorised staff reads private data through audited RPC');
reset role;
select is((select count(*)::integer from public.audit_logs where action='professional_private.read'),1,
  'staff private read was audited');

update public.professional_profiles set deleted_at=now()
where id='c2000000-0000-4000-8000-000000000001';
set local role anon;
select is((select count(*)::integer from public.professional_profiles),0,'soft-deleted profile hidden publicly');
select is((select count(*)::integer from public.professional_categories),0,'soft-deleted profile category links hidden');
select is((select count(*)::integer from public.professional_services),0,'soft-deleted profile services hidden');
select is((select count(*)::integer from public.service_packages),0,'soft-deleted profile packages hidden');
select is((select count(*)::integer from public.availability_rules),0,'soft-deleted profile rules hidden');
select is((select count(*)::integer from public.availability_exceptions),0,'soft-deleted profile exceptions hidden');
select is((select count(*)::integer from public.portfolio_items),0,'soft-deleted profile portfolio hidden');
reset role;

select * from finish();
rollback;
