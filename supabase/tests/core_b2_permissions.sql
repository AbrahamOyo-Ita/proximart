begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at)
values
('66666666-6666-4666-8666-666666666666','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b2-permissions-owner@example.invalid','',now()),
('77777777-7777-4777-8777-777777777777','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b2-permissions-other@example.invalid','',now()),
('88888888-8888-4888-8888-888888888888','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b2-permissions-manager@example.invalid','',now()),
('99999999-9999-4999-8999-999999999999','00000000-0000-0000-0000-000000000000','authenticated','authenticated','b2-permissions-admin@example.invalid','',now());
insert into public.staff_roles(user_id,role,city_id) values
('88888888-8888-4888-8888-888888888888','city_manager',(select id from public.cities where slug='calabar')),
('99999999-9999-4999-8999-999999999999','admin',null);

select ok(not has_table_privilege('anon','public.user_roles','SELECT'),'anon cannot read marketplace roles');
select ok(not has_table_privilege('anon','public.staff_roles','SELECT'),'anon cannot read staff roles');
select ok(not has_table_privilege('anon','public.devices','SELECT'),'anon cannot read devices');
select ok(not has_table_privilege('anon','public.blocked_users','SELECT'),'anon cannot read blocks');
select ok(not has_table_privilege('authenticated','public.feature_flags','UPDATE'),'flags have no client update');
select ok(not has_table_privilege('authenticated','public.app_config','UPDATE'),'config has no client update');
select ok(not has_column_privilege('authenticated','public.devices','trusted_at','UPDATE'),'client cannot mark device trusted');
select ok(not has_column_privilege('authenticated','public.addresses','owner_id','UPDATE'),'client cannot transfer address');
set local role anon;
select is((select count(*)::integer from public.feature_flags),7,'anon reads public flags');
select is((select count(*)::integer from public.app_config),0,'anon sees no private config');
select ok(not has_table_privilege('anon','public.profiles','SELECT'),'anon cannot read raw profiles');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','66666666-6666-4666-8666-666666666666',true);
insert into public.addresses(owner_id,area_id,label,line)
select '66666666-6666-4666-8666-666666666666',a.id,'Home ' || n,'Line 123 Calabar'
from generate_series(1,10) n cross join lateral
  (select id from public.areas where slug='marian' limit 1) a;
select is((select count(*)::integer from public.addresses),10,'owner reads ten addresses');
select is((select count(*)::integer from public.staff_roles),0,'ordinary owner sees no staff assignments');
select throws_ok($$insert into public.addresses(owner_id,area_id,label,line)
  values ('66666666-6666-4666-8666-666666666666',
  (select id from public.areas where slug='marian'),'Extra','Line 123 Calabar')$$,
  '23514','address limit reached','eleventh address rejected');
insert into public.devices(owner_id,installation_id,platform)
values ('66666666-6666-4666-8666-666666666666','aaaaaaaa-6666-4666-8666-666666666666','web');
select is((select count(*)::integer from public.devices),1,'owner reads device');
insert into public.blocked_users(blocker_id,blocked_id)
values ('66666666-6666-4666-8666-666666666666','77777777-7777-4777-8777-777777777777');
select ok(app_private.is_blocked('66666666-6666-4666-8666-666666666666',
  '77777777-7777-4777-8777-777777777777'),'blocked helper checks both directions');
select set_config('request.jwt.claim.sub','77777777-7777-4777-8777-777777777777',true);
select is((select count(*)::integer from public.addresses),0,'other user cannot read address');
select is((select count(*)::integer from public.devices),0,'other user cannot read device');
select is((select count(*)::integer from public.blocked_users),0,'blocked user cannot read blocker list');
select is((select count(*)::integer from public.staff_roles),0,'other user cannot read staff roles');
select is((select count(*)::integer from public.profiles),1,'other user reads only own raw profile');
select set_config('request.jwt.claim.sub','88888888-8888-4888-8888-888888888888',true);
select ok(app_private.staff_city_scope((select id from public.cities where slug='calabar')),
  'manager has own city scope');
select ok(not app_private.staff_city_scope((select id from public.cities where slug='uyo')),
  'manager has no other city scope');
select lives_ok($$select public.save_area(null,(select id from public.cities where slug='calabar'),
  'test-area','Test Area',null,8.34,4.97,99,true,'Create area for test')$$,
  'manager can create own city area');
select throws_ok($$select public.save_area(null,(select id from public.cities where slug='uyo'),
  'test-area','Test Area',null,7.93,5.03,99,true,'Create area for test')$$,
  '42501','city scope denied','manager cannot create other city area');
select throws_ok($$select public.save_city((select id from public.cities where slug='uyo'),
  'uyo','Uyo','Akwa Ibom','AK',7.93,5.03,2,true,'Change other city')$$,
  '42501','city scope denied','manager cannot edit other city');
select throws_ok($$select public.save_feature_flag('rentals',null,true,'test',true,'Enable for test')$$,
  '42501','admin required','manager cannot change feature flag');
select set_config('request.jwt.claim.sub','99999999-9999-4999-8999-999999999999',true);
select is((select count(*)::integer from public.addresses),0,'admin cannot directly read customer addresses');
select is((select count(*)::integer from public.devices),0,'admin cannot directly read customer devices');
select is((select count(*)::integer from public.blocked_users),0,'admin cannot directly read customer blocks');
select is((select count(*)::integer from public.profile_private),1,'admin sees only own private profile');
select lives_ok($$select public.save_feature_flag('rentals',null,true,'test',true,'Enable for test')$$,
  'admin can change flag');
select lives_ok($$select public.save_app_config('test_setting','{"enabled":true}',false,'Save test setting')$$,
  'admin can change config');
select is((select count(*)::integer from public.app_config),0,'admin cannot directly read private config');
reset role;
select is((select count(*)::integer from public.audit_logs where action in
  ('area.save','feature_flag.save','app_config.save')),3,'staff writes each create an audit entry');

select * from finish();
rollback;
