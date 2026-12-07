begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,raw_user_meta_data)
values
('33333333-3333-4333-8333-333333333333','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b2-owner@example.invalid','',now(),'{"first_name":"Ada","last_name":"Okon"}'),
('44444444-4444-4444-8444-444444444444','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b2-other@example.invalid','',now(),'{"first_name":"Bassey","last_name":"Etim"}'),
('55555555-5555-4555-8555-555555555555','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b2-admin@example.invalid','',now(),'{"first_name":"Admin","last_name":"Test"}');

select is((select first_name from public.profiles where id='33333333-3333-4333-8333-333333333333'), 'Ada', 'auth trigger creates profile');
select is((select count(*)::integer from public.profile_private where user_id='33333333-3333-4333-8333-333333333333'),1,'auth trigger creates private row');
select is((select count(*)::integer from public.accounts where auth_user_id='33333333-3333-4333-8333-333333333333'),1,'auth trigger creates audit-compatible account');
select is((select count(*)::integer from public.user_roles where user_id='33333333-3333-4333-8333-333333333333' and role='customer'),1,
  'auth trigger assigns customer role');
update auth.users set phone='+2348012345678',phone_confirmed_at=now()
where id='33333333-3333-4333-8333-333333333333';
select is((select phone from public.profile_private where user_id='33333333-3333-4333-8333-333333333333'),
  '+2348012345678','Auth contact update syncs private phone');
select ok((select phone_verified_at is not null from public.profiles where id='33333333-3333-4333-8333-333333333333'),
  'Auth confirmation syncs verification timestamp');
select is((select count(*)::integer from public.cities),2,'two cities seeded');
select is((select count(*)::integer from public.areas),20,'twenty areas seeded');
select is((select count(*)::integer from public.feature_flags),7,'seven flags seeded');
select is((select count(*)::integer from public.feature_flags where enabled),0,'unfinished features start disabled');
select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relname in
  ('cities','areas','profiles','profile_private','user_roles','staff_roles','addresses','devices','blocked_users','feature_flags','app_config')
  and c.relrowsecurity),11,'every B2 table has RLS');
select ok(not has_table_privilege('authenticated','public.user_roles','INSERT'),'client cannot insert roles');
select ok(not has_table_privilege('authenticated','public.staff_roles','INSERT'),'client cannot grant staff');
select ok(not has_table_privilege('authenticated','public.audit_logs','INSERT'),'client cannot forge audit');
select ok(not has_table_privilege('authenticated','public.profiles','UPDATE'),'table-wide profile update not granted');
select ok(has_column_privilege('authenticated','public.profiles','first_name','UPDATE'),'safe name update granted');
select ok(not has_column_privilege('authenticated','public.profiles','phone_verified_at','UPDATE'),'phone verification update denied');

-- A seeded city is disabled inside the transaction to prove public filtering.
update public.cities set is_active=false where slug='uyo';
set local role anon;
select is((select count(*)::integer from public.cities),1,'anon sees active city only');
select is((select count(*)::integer from public.areas),10,'anon sees active city areas only');
select ok(not has_table_privilege('anon','public.profile_private','SELECT'),'anon cannot read private profiles');
select ok(not has_table_privilege('anon','public.addresses','SELECT'),'anon cannot read addresses');
select is((select count(*)::integer from public.public_profiles where first_name='Ada'),1,'public view exposes display identity');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','33333333-3333-4333-8333-333333333333',true);
select is((select count(*)::integer from public.profile_private),1,'owner sees own private profile');
select is((select count(*)::integer from public.profiles),1,'owner sees own profile only');
select lives_ok($$select public.add_marketplace_role('professional')$$,'owner can add marketplace role');
select ok(app_private.has_role('professional'::public.marketplace_role),'marketplace helper sees role');
select lives_ok($$select public.pause_role('professional')$$,'owner can pause role');
select ok(not app_private.has_role('professional'::public.marketplace_role),'paused role is inactive');
select throws_ok($$select public.add_marketplace_role('agent')$$,'42501','role requires staff approval','agent cannot self-grant');
select throws_ok($$select public.grant_staff_role('44444444-4444-4444-8444-444444444444','support',null,'Grant for a test')$$,
  '42501','super admin required','ordinary user cannot grant staff');
select set_config('request.jwt.claim.sub','44444444-4444-4444-8444-444444444444',true);
select is((select count(*)::integer from public.profile_private),1,'other user sees own private row only');
select is((select count(*)::integer from public.user_roles),1,'other user sees only own customer role');
reset role;

insert into public.staff_roles(user_id,role) values ('55555555-5555-4555-8555-555555555555','super_admin');
set local role authenticated;
select set_config('request.jwt.claim.sub','55555555-5555-4555-8555-555555555555',true);
select ok(app_private.has_staff_role('super_admin'),'super admin helper sees assignment');
select lives_ok($$select public.grant_staff_role('44444444-4444-4444-8444-444444444444','support',null,'B2 support role grant')$$,
  'super admin can grant staff');
select is((select count(*)::integer from public.staff_roles where user_id='55555555-5555-4555-8555-555555555555'),1,
  'super admin sees own assignment only');
reset role;
select is((select count(*)::integer from public.audit_logs where action='staff_role.grant'),1,'grant writes audit in same transaction');
select throws_ok($$update public.audit_logs set reason='changed reason' where action='staff_role.grant'$$,
  '55000','audit logs are append-only','audit update rejected');
select throws_ok($$delete from public.audit_logs where action='staff_role.grant'$$,
  '55000','audit logs are append-only','audit delete rejected');

select * from finish();
rollback;
