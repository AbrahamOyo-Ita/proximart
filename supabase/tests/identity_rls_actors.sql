begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users(id, instance_id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'proximart-test-owner@example.invalid', '', now()),
  ('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'proximart-test-other@example.invalid', '', now());
update public.accounts set id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  display_name='Owner Test', state='active'
where auth_user_id='11111111-1111-4111-8111-111111111111';
update public.accounts set id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  display_name='Other Test', state='pending'
where auth_user_id='22222222-2222-4222-8222-222222222222';
insert into public.account_private(account_id, phone_e164)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '+2348012345678');
insert into public.staff_memberships(account_id, role)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'support');
insert into public.audit_logs(actor_id, actor_role, action, table_name, record_id, reason)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'support', 'test.read', 'accounts',
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Test audit reason');

set local role anon;
select is((select count(*)::integer from public.accounts), 1, 'anon sees active accounts only');
select ok(not has_table_privilege('anon', 'public.account_private', 'SELECT'), 'anon cannot read private rows');
select ok(not has_table_privilege('anon', 'public.staff_memberships', 'SELECT'), 'anon cannot read staff assignments');
select ok(not has_table_privilege('anon', 'public.audit_logs', 'SELECT'), 'anon cannot read audit logs');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select is((select count(*)::integer from public.account_private), 1, 'owner reads own private row');
select ok(app_private.has_role('support'::public.staff_role), 'assigned staff role is recognised');
select ok(not has_table_privilege('authenticated', 'public.accounts', 'UPDATE'), 'owner cannot directly change account state');
select ok(not has_table_privilege('authenticated', 'public.staff_memberships', 'INSERT'), 'staff cannot grant roles');
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select is((select count(*)::integer from public.account_private), 0, 'another user cannot read private row');
select ok(not app_private.has_role('support'::public.staff_role), 'another user has no staff role');
select is((select count(*)::integer from public.accounts), 2, 'owner sees own pending account and active account');
select ok(not has_table_privilege('authenticated', 'public.audit_logs', 'SELECT'), 'staff cannot directly read sensitive audit logs');
reset role;

select * from finish();
rollback;
