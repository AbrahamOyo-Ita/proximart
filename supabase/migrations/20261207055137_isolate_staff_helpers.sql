-- Keep security-definer RLS helpers callable inside policies but outside
-- PostgREST's exposed public schema.
create schema app_private;
revoke all on schema app_private from public, anon;
grant usage on schema app_private to authenticated;

alter function public.has_role(public.staff_role) set schema app_private;
alter function public.is_staff() set schema app_private;

revoke all on function app_private.has_role(public.staff_role) from public, anon;
revoke all on function app_private.is_staff() from public, anon;
grant execute on function app_private.has_role(public.staff_role),
  app_private.is_staff() to authenticated;
