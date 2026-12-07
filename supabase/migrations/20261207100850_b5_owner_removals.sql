-- B5 follow-up for two B2/B3 bugs found while testing B5.
--
-- 1. Owner soft deletes failed. A client `update ... set deleted_at = now()` on
--    blocked_users, addresses and devices is rejected because Postgres checks the new row
--    against the SELECT policy, which hides deleted rows. Owners now remove rows through
--    the functions below, and the direct deleted_at grant is withdrawn so no client keeps
--    calling a path that cannot work. block_user also re-blocks after an unblock, which
--    a plain insert could not do because of the (blocker_id, blocked_id) unique key.
-- 2. Removed catalogue rows leaked. The signed-in read policies on six catalogue tables
--    wrote an unqualified deleted_at inside a subquery on professional_profiles, so it
--    resolved to p.deleted_at and soft-deleted services, packages, portfolio items,
--    categories and availability stayed visible to every signed-in user. The policies
--    are recreated with the row's own column. Owners still see their removed rows.

create function public.block_user(p_user_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  if p_user_id is null or p_user_id = v_uid then
    raise exception 'choose another account to block' using errcode = '22023'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'account not found' using errcode = 'P0002'; end if;
  insert into public.blocked_users(blocker_id, blocked_id) values (v_uid, p_user_id)
  on conflict (blocker_id, blocked_id) do update set deleted_at = null
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.block_user(uuid) from public, anon;
grant execute on function public.block_user(uuid) to authenticated;

create function public.unblock_user(p_user_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign in required' using errcode = '42501'; end if;
  update public.blocked_users set deleted_at = now()
  where blocker_id = auth.uid() and blocked_id = p_user_id and deleted_at is null;
  return found;
end;
$$;
revoke all on function public.unblock_user(uuid) from public, anon;
grant execute on function public.unblock_user(uuid) to authenticated;

create function public.remove_address(p_address_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign in required' using errcode = '42501'; end if;
  update public.addresses set deleted_at = now()
  where id = p_address_id and owner_id = auth.uid() and deleted_at is null;
  if not found then raise exception 'address not found' using errcode = 'P0002'; end if;
  return true;
end;
$$;
revoke all on function public.remove_address(uuid) from public, anon;
grant execute on function public.remove_address(uuid) to authenticated;

create function public.remove_device(p_device_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign in required' using errcode = '42501'; end if;
  update public.devices set deleted_at = now(), push_subscription = null
  where id = p_device_id and owner_id = auth.uid() and deleted_at is null;
  if not found then raise exception 'device not found' using errcode = 'P0002'; end if;
  return true;
end;
$$;
revoke all on function public.remove_device(uuid) from public, anon;
grant execute on function public.remove_device(uuid) to authenticated;

revoke update (deleted_at) on public.blocked_users from authenticated;
revoke update (deleted_at) on public.addresses from authenticated;
revoke update (deleted_at) on public.devices from authenticated;

drop policy professional_services_authenticated_read on public.professional_services;
create policy professional_services_authenticated_read on public.professional_services for select to authenticated
using (exists (select 1 from public.professional_profiles p where p.id = professional_services.professional_id and
  (p.owner_id = (select auth.uid()) or
   (p.status = 'active' and p.deleted_at is null and professional_services.deleted_at is null and professional_services.is_active))));
drop policy service_packages_authenticated_read on public.service_packages;
create policy service_packages_authenticated_read on public.service_packages for select to authenticated
using (exists (select 1 from public.professional_profiles p where p.id = service_packages.professional_id and
  (p.owner_id = (select auth.uid()) or
   (p.status = 'active' and p.deleted_at is null and service_packages.deleted_at is null and service_packages.is_active))));
drop policy portfolio_items_authenticated_read on public.portfolio_items;
create policy portfolio_items_authenticated_read on public.portfolio_items for select to authenticated
using (exists (select 1 from public.professional_profiles p where p.id = portfolio_items.professional_id and
  (p.owner_id = (select auth.uid()) or
   (p.status = 'active' and p.deleted_at is null and portfolio_items.deleted_at is null))));
drop policy professional_categories_authenticated_read on public.professional_categories;
create policy professional_categories_authenticated_read on public.professional_categories for select to authenticated
using (exists (select 1 from public.professional_profiles p where p.id = professional_categories.professional_id and
  (p.owner_id = (select auth.uid()) or
   (p.status = 'active' and p.deleted_at is null and professional_categories.deleted_at is null))));
drop policy availability_rules_authenticated_read on public.availability_rules;
create policy availability_rules_authenticated_read on public.availability_rules for select to authenticated
using (exists (select 1 from public.professional_profiles p where p.id = availability_rules.professional_id and
  (p.owner_id = (select auth.uid()) or
   (p.status = 'active' and p.deleted_at is null and availability_rules.deleted_at is null))));
drop policy availability_exceptions_authenticated_read on public.availability_exceptions;
create policy availability_exceptions_authenticated_read on public.availability_exceptions for select to authenticated
using (exists (select 1 from public.professional_profiles p where p.id = availability_exceptions.professional_id and
  (p.owner_id = (select auth.uid()) or
   (p.status = 'active' and p.deleted_at is null and availability_exceptions.deleted_at is null))));
