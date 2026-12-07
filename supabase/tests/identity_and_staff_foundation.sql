begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

select has_table('public', 'accounts', 'accounts table exists');
select has_table('public', 'account_private', 'account_private table exists');
select has_table('public', 'staff_memberships', 'staff_memberships table exists');
select has_table('public', 'audit_logs', 'audit_logs table exists');
select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in
      ('accounts','account_private','staff_memberships','audit_logs') and c.relrowsecurity),
  4, 'all foundation tables have RLS');
select is((select count(*)::integer from pg_policies where schemaname = 'public'
  and tablename = 'staff_memberships'), 0, 'staff membership default denies clients');
select is((select count(*)::integer from pg_policies where schemaname = 'public'
  and tablename = 'audit_logs'), 0, 'audit log default denies clients');
select is((select count(*)::integer from pg_policies where schemaname = 'public'
  and tablename = 'account_private' and cmd <> 'SELECT'), 0,
  'private data has no client write policy');
select is((select count(*)::integer from pg_policies where schemaname = 'public'
  and tablename = 'accounts' and cmd <> 'SELECT'), 0,
  'account state has no client write policy');
select is((select count(*)::integer from pg_policies where schemaname = 'public'
  and tablename = 'accounts' and roles = '{anon}' and cmd = 'SELECT'), 1,
  'anonymous account read is explicit');
select is((select count(*)::integer from pg_policies where schemaname = 'public'
  and tablename = 'account_private' and roles = '{authenticated}' and cmd = 'SELECT'), 1,
  'private owner read is explicit');
select ok(not has_function_privilege('authenticated',
  'public.log_audit(text,text,uuid,jsonb,jsonb,text)', 'EXECUTE'),
  'authenticated cannot invoke audit writer');
select has_trigger('public', 'audit_logs', 'audit_logs_immutable', 'audit log immutability trigger exists');
select has_function('app_private', 'has_role', array['public.staff_role']);
select * from finish();
rollback;
