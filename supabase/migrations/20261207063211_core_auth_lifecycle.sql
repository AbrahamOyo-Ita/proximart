-- Keep Auth as the source of truth for contact and verification fields.
create or replace function app_private.create_auth_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_first text := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''), 'Member'), 80);
  v_last text := left(coalesce(trim(new.raw_user_meta_data ->> 'last_name'), ''), 80);
begin
  insert into public.profiles(id, first_name, last_name, phone_verified_at)
  values (new.id, v_first, v_last, new.phone_confirmed_at)
  on conflict (id) do nothing;
  insert into public.profile_private(user_id, phone, email)
  values (new.id, nullif(new.phone, ''), new.email)
  on conflict (user_id) do nothing;
  insert into public.accounts(auth_user_id, display_name, state)
  values (new.id, left(trim(v_first || ' ' || v_last), 80), 'active')
  on conflict (auth_user_id) do nothing;
  insert into public.user_roles(user_id, role) values (new.id, 'customer')
  on conflict (user_id, role) do nothing;
  return new;
end;
$$;

create function app_private.sync_auth_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.phone_confirmed_at is distinct from old.phone_confirmed_at then
    update public.profiles set phone_verified_at = new.phone_confirmed_at where id = new.id;
  end if;
  if new.phone is distinct from old.phone or new.email is distinct from old.email then
    update public.profile_private set phone = nullif(new.phone, ''), email = new.email
    where user_id = new.id;
  end if;
  return new;
end;
$$;
revoke all on function app_private.sync_auth_profile() from public, anon, authenticated;
create trigger on_auth_user_contact_changed after update of phone, email, phone_confirmed_at on auth.users
for each row execute function app_private.sync_auth_profile();

insert into public.user_roles(user_id, role)
select p.id, 'customer'::public.marketplace_role from public.profiles p
on conflict (user_id, role) do nothing;
