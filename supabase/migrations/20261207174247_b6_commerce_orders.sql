-- B6: local stores, products with stock, used items, and orders (PRD 8, 9).
--
-- * Listings are written through owner functions, never by direct table grants, because
--   every listing carries a price. Owners may publish, pause and remove their own
--   listings; Moderators act through moderation reports.
-- * An order has one seller. create_order reprices from locked rows, reserves stock and
--   starts in pending_payment; the payments migration moves it on after a verified
--   Paystack payment. Unpaid orders are cancelled after 30 minutes and release stock.
-- * Order moves are rows in order_transitions, applied by app_private.apply_order_transition
--   with an event and notices, exactly like bookings.

create extension if not exists btree_gist with schema extensions;

create type public.listing_status as enum ('draft', 'active', 'paused', 'reserved', 'sold', 'removed');
create type public.fulfilment_mode as enum ('pickup', 'delivery');
create type public.trade_actor as enum ('customer', 'provider', 'system', 'resolution');
create type public.order_status as enum
  ('pending_payment', 'awaiting_seller', 'confirmed', 'preparing', 'ready_for_pickup', 'sent',
   'delivered', 'customer_confirmed', 'cancelled', 'refunded', 'disputed', 'resolved');
create type public.item_condition as enum ('new', 'like_new', 'good', 'fair', 'for_parts');

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
  name text not null check (length(trim(name)) between 2 and 80),
  tagline text not null default '' check (length(tagline) <= 140),
  description text not null default '' check (length(description) <= 2000),
  city_id uuid not null references public.cities(id) on delete restrict,
  area_id uuid not null,
  logo_path text,
  delivery_fee_kobo bigint not null default 0 check (delivery_fee_kobo >= 0),
  offers_delivery boolean not null default false,
  offers_pickup boolean not null default true,
  status public.listing_status not null default 'draft'
    check (status in ('draft', 'active', 'paused', 'removed')),
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint stores_area_city_fk foreign key (area_id, city_id) references public.areas(id, city_id) on delete restrict,
  constraint stores_fulfilment check (offers_delivery or offers_pickup)
);
create index stores_owner on public.stores(owner_id);
create index stores_city_status on public.stores(city_id, status, created_at desc);
create index stores_area on public.stores(area_id, city_id);
create index stores_name_trgm on public.stores using gin (name extensions.gin_trgm_ops);
create trigger stores_updated_at before update on public.stores
for each row execute function public.set_updated_at();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,79}$'),
  name text not null check (length(trim(name)) between 2 and 120),
  description text not null default '' check (length(description) <= 4000),
  price_kobo bigint not null check (price_kobo > 0),
  compare_at_price_kobo bigint check (compare_at_price_kobo is null or compare_at_price_kobo > price_kobo),
  status public.listing_status not null default 'draft'
    check (status in ('draft', 'active', 'paused', 'removed')),
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_store_status on public.products(store_id, status, created_at desc);
create index products_name_trgm on public.products using gin (name extensions.gin_trgm_ops);
create trigger products_updated_at before update on public.products
for each row execute function public.set_updated_at();

-- Stock is changed only by owner functions and order functions, under a row lock.
create table public.inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products(id) on delete restrict,
  available_qty integer not null default 0 check (available_qty >= 0),
  reserved_qty integer not null default 0 check (reserved_qty >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger inventory_updated_at before update on public.inventory
for each row execute function public.set_updated_at();

create table public.used_items (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,79}$'),
  title text not null check (length(trim(title)) between 3 and 120),
  description text not null default '' check (length(description) <= 4000),
  condition public.item_condition not null,
  known_faults text not null default '' check (length(known_faults) <= 1000),
  price_kobo bigint not null check (price_kobo > 0),
  negotiable boolean not null default false,
  city_id uuid not null references public.cities(id) on delete restrict,
  area_id uuid not null,
  status public.listing_status not null default 'draft',
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint used_items_area_city_fk foreign key (area_id, city_id) references public.areas(id, city_id) on delete restrict
);
create index used_items_seller on public.used_items(seller_id, status);
create index used_items_city_status on public.used_items(city_id, status, created_at desc);
create index used_items_area on public.used_items(area_id, city_id);
create index used_items_title_trgm on public.used_items using gin (title extensions.gin_trgm_ops);
create trigger used_items_updated_at before update on public.used_items
for each row execute function public.set_updated_at();

create sequence public.order_reference_seq;
revoke all on sequence public.order_reference_seq from public, anon, authenticated;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^OR-[0-9]{4}-[0-9]{6,}$'),
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  seller_id uuid not null references public.profiles(id) on delete restrict,
  store_id uuid references public.stores(id) on delete restrict,
  status public.order_status not null default 'pending_payment',
  fulfilment public.fulfilment_mode not null,
  address_id uuid references public.addresses(id) on delete restrict,
  delivery_note text check (delivery_note is null or length(delivery_note) <= 500),
  subtotal_kobo bigint not null check (subtotal_kobo > 0),
  delivery_fee_kobo bigint not null default 0 check (delivery_fee_kobo >= 0),
  service_fee_kobo bigint not null default 0 check (service_fee_kobo >= 0),
  total_kobo bigint not null,
  pay_by timestamptz not null,
  delivered_at timestamptz,
  closed_at timestamptz,
  settlement_hold boolean not null default false,
  settlement_hold_dispute_id uuid references public.disputes(id) on delete restrict,
  idempotency_key text not null check (length(idempotency_key) between 8 and 120),
  input_hash text not null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (buyer_id, idempotency_key),
  constraint orders_distinct_parties check (buyer_id <> seller_id),
  constraint orders_total check (total_kobo = subtotal_kobo + delivery_fee_kobo + service_fee_kobo),
  constraint orders_delivery_address check ((fulfilment = 'delivery') = (address_id is not null)),
  constraint orders_settlement_hold_link check (settlement_hold = (settlement_hold_dispute_id is not null))
);
create index orders_buyer on public.orders(buyer_id, created_at desc);
create index orders_seller on public.orders(seller_id, status, created_at desc);
create index orders_store on public.orders(store_id);
create index orders_address on public.orders(address_id);
create index orders_unpaid on public.orders(pay_by) where status = 'pending_payment';
create index orders_settlement_hold on public.orders(settlement_hold_dispute_id);
create trigger orders_updated_at before update on public.orders
for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  product_id uuid references public.products(id) on delete restrict,
  used_item_id uuid references public.used_items(id) on delete restrict,
  name_snapshot text not null,
  quantity integer not null check (quantity between 1 and 99),
  unit_price_kobo bigint not null check (unit_price_kobo > 0),
  line_total_kobo bigint generated always as (quantity * unit_price_kobo) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint order_items_one_target check (num_nonnulls(product_id, used_item_id) = 1),
  constraint order_items_used_single check (used_item_id is null or quantity = 1)
);
create index order_items_order on public.order_items(order_id);
create index order_items_product on public.order_items(product_id);
create index order_items_used_item on public.order_items(used_item_id);
create trigger order_items_updated_at before update on public.order_items
for each row execute function public.set_updated_at();

create table public.order_transitions (
  id uuid primary key default gen_random_uuid(),
  from_status public.order_status not null,
  to_status public.order_status not null,
  actor public.trade_actor not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (from_status, to_status, actor)
);
create trigger order_transitions_updated_at before update on public.order_transitions
for each row execute function public.set_updated_at();
insert into public.order_transitions(from_status, to_status, actor) values
('pending_payment', 'awaiting_seller', 'system'), ('pending_payment', 'cancelled', 'customer'),
('pending_payment', 'cancelled', 'system'),
('awaiting_seller', 'confirmed', 'provider'), ('awaiting_seller', 'cancelled', 'customer'),
('awaiting_seller', 'cancelled', 'provider'), ('awaiting_seller', 'cancelled', 'system'),
('confirmed', 'cancelled', 'customer'), ('confirmed', 'cancelled', 'provider'),
('confirmed', 'preparing', 'provider'),
('preparing', 'ready_for_pickup', 'provider'), ('preparing', 'sent', 'provider'),
('ready_for_pickup', 'delivered', 'provider'), ('ready_for_pickup', 'delivered', 'customer'),
('sent', 'delivered', 'provider'), ('sent', 'delivered', 'customer'), ('sent', 'disputed', 'customer'),
('delivered', 'customer_confirmed', 'customer'), ('delivered', 'customer_confirmed', 'system'),
('delivered', 'disputed', 'customer'), ('delivered', 'disputed', 'provider'),
('cancelled', 'refunded', 'system'),
('disputed', 'resolved', 'resolution');

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  from_status public.order_status,
  to_status public.order_status not null,
  actor public.trade_actor not null,
  actor_id uuid references public.profiles(id) on delete restrict,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index order_events_order on public.order_events(order_id, created_at, id);
create index order_events_actor on public.order_events(actor_id);
create trigger order_events_updated_at before update on public.order_events
for each row execute function public.set_updated_at();
create trigger order_events_append_only before update or delete on public.order_events
for each row execute function app_private.reject_append_only_change();

-- RLS: listings are public when active; owners see their own; order rows only the parties.
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.inventory enable row level security;
alter table public.used_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_transitions enable row level security;
alter table public.order_events enable row level security;

create policy stores_public_read on public.stores for select to anon, authenticated
using (status = 'active' and deleted_at is null);
create policy stores_owner_read on public.stores for select to authenticated
using (owner_id = (select auth.uid()));
create policy products_public_read on public.products for select to anon, authenticated
using (status = 'active' and deleted_at is null and exists (select 1 from public.stores s
  where s.id = products.store_id and s.status = 'active' and s.deleted_at is null));
create policy products_owner_read on public.products for select to authenticated
using (exists (select 1 from public.stores s where s.id = products.store_id and s.owner_id = (select auth.uid())));
create policy inventory_public_read on public.inventory for select to anon, authenticated
using (exists (select 1 from public.products p join public.stores s on s.id = p.store_id
  where p.id = inventory.product_id and ((p.status = 'active' and p.deleted_at is null and s.status = 'active')
    or s.owner_id = (select auth.uid()))));
create policy used_items_public_read on public.used_items for select to anon, authenticated
using (status in ('active', 'reserved') and deleted_at is null);
create policy used_items_owner_read on public.used_items for select to authenticated
using (seller_id = (select auth.uid()));
create policy orders_party_read on public.orders for select to authenticated
using ((select auth.uid()) in (buyer_id, seller_id) and deleted_at is null);
create policy order_items_party_read on public.order_items for select to authenticated
using (exists (select 1 from public.orders o where o.id = order_items.order_id
  and (select auth.uid()) in (o.buyer_id, o.seller_id)));
create policy order_transitions_read on public.order_transitions for select to authenticated using (true);
create policy order_events_party_read on public.order_events for select to authenticated
using (exists (select 1 from public.orders o where o.id = order_events.order_id
  and (select auth.uid()) in (o.buyer_id, o.seller_id)));
-- Staff with a case or Finance duties read orders through these policies.
create policy orders_staff_read on public.orders for select to authenticated
using (app_private.has_staff_role('finance') or app_private.has_staff_role('admin')
  or app_private.has_staff_role('super_admin') or exists (select 1 from public.disputes d
    where d.id = orders.settlement_hold_dispute_id and app_private.can_access_case(d.id)));

revoke all on public.stores, public.products, public.inventory, public.used_items, public.orders,
  public.order_items, public.order_transitions, public.order_events from anon, authenticated;
grant select on public.stores, public.products, public.inventory, public.used_items to anon, authenticated;
grant select on public.orders, public.order_items, public.order_transitions, public.order_events to authenticated;

-- ---------- Owner listing functions ----------

create function app_private.assert_owner_status(p_status public.listing_status) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if p_status not in ('draft', 'active', 'paused', 'removed') then
    raise exception 'owners can set draft, active, paused or removed' using errcode = '22023'; end if;
end;
$$;

-- p_store: {"slug","name","tagline","description","city_id","area_id","delivery_fee_kobo",
--   "offers_delivery","offers_pickup","status"}. Omit p_store_id to create.
create function public.save_store(p_store_id uuid, p_store jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_status public.listing_status;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and deleted_at is null) then
    raise exception 'active account required' using errcode = '42501'; end if;
  if jsonb_typeof(p_store) is distinct from 'object' then
    raise exception 'store details required' using errcode = '22023'; end if;
  v_status := coalesce(p_store ->> 'status', 'draft')::public.listing_status;
  perform app_private.assert_owner_status(v_status);
  if p_store_id is null then
    if (select count(*) from public.stores where owner_id = v_uid and deleted_at is null) >= 3 then
      raise exception 'store limit reached' using errcode = '23514'; end if;
    insert into public.stores(owner_id, slug, name, tagline, description, city_id, area_id,
      delivery_fee_kobo, offers_delivery, offers_pickup, status)
    values (v_uid, p_store ->> 'slug', trim(p_store ->> 'name'), coalesce(p_store ->> 'tagline', ''),
      coalesce(p_store ->> 'description', ''), (p_store ->> 'city_id')::uuid, (p_store ->> 'area_id')::uuid,
      coalesce((p_store ->> 'delivery_fee_kobo')::bigint, 0), coalesce((p_store ->> 'offers_delivery')::boolean, false),
      coalesce((p_store ->> 'offers_pickup')::boolean, true), v_status)
    returning id into v_id;
  else
    update public.stores set name = coalesce(trim(p_store ->> 'name'), name),
      tagline = coalesce(p_store ->> 'tagline', tagline), description = coalesce(p_store ->> 'description', description),
      delivery_fee_kobo = coalesce((p_store ->> 'delivery_fee_kobo')::bigint, delivery_fee_kobo),
      offers_delivery = coalesce((p_store ->> 'offers_delivery')::boolean, offers_delivery),
      offers_pickup = coalesce((p_store ->> 'offers_pickup')::boolean, offers_pickup),
      status = v_status, deleted_at = case when v_status = 'removed' then coalesce(deleted_at, now()) end
    where id = p_store_id and owner_id = v_uid and (deleted_at is null or v_status <> 'removed')
    returning id into v_id;
    if v_id is null then raise exception 'store not found' using errcode = 'P0002'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.save_store(uuid, jsonb) from public, anon;
grant execute on function public.save_store(uuid, jsonb) to authenticated;

-- p_product: {"slug","name","description","price_kobo","compare_at_price_kobo","status","stock"}
create function public.save_product(p_store_id uuid, p_product_id uuid, p_product jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_status public.listing_status;
begin
  if v_uid is null or not exists (select 1 from public.stores where id = p_store_id and owner_id = v_uid
    and deleted_at is null) then raise exception 'store owner required' using errcode = '42501'; end if;
  if jsonb_typeof(p_product) is distinct from 'object' then
    raise exception 'product details required' using errcode = '22023'; end if;
  v_status := coalesce(p_product ->> 'status', 'draft')::public.listing_status;
  perform app_private.assert_owner_status(v_status);
  if p_product_id is null then
    insert into public.products(store_id, slug, name, description, price_kobo, compare_at_price_kobo, status)
    values (p_store_id, p_product ->> 'slug', trim(p_product ->> 'name'), coalesce(p_product ->> 'description', ''),
      (p_product ->> 'price_kobo')::bigint, (p_product ->> 'compare_at_price_kobo')::bigint, v_status)
    returning id into v_id;
    insert into public.inventory(product_id, available_qty)
    values (v_id, coalesce((p_product ->> 'stock')::integer, 0));
  else
    update public.products set name = coalesce(trim(p_product ->> 'name'), name),
      description = coalesce(p_product ->> 'description', description),
      price_kobo = coalesce((p_product ->> 'price_kobo')::bigint, price_kobo),
      compare_at_price_kobo = case when p_product ? 'compare_at_price_kobo'
        then (p_product ->> 'compare_at_price_kobo')::bigint else compare_at_price_kobo end,
      status = v_status, deleted_at = case when v_status = 'removed' then coalesce(deleted_at, now()) end
    where id = p_product_id and store_id = p_store_id returning id into v_id;
    if v_id is null then raise exception 'product not found' using errcode = 'P0002'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.save_product(uuid, uuid, jsonb) from public, anon;
grant execute on function public.save_product(uuid, uuid, jsonb) to authenticated;

-- Owner sets the stock they can sell now. Reserved units stay reserved.
create function public.set_product_stock(p_product_id uuid, p_available integer) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_qty integer;
begin
  if p_available is null or p_available not between 0 and 100000 then
    raise exception 'stock must be between 0 and 100000' using errcode = '22023'; end if;
  update public.inventory i set available_qty = p_available
  from public.products p join public.stores s on s.id = p.store_id
  where i.product_id = p_product_id and p.id = i.product_id and s.owner_id = auth.uid()
  returning i.available_qty into v_qty;
  if v_qty is null then raise exception 'product not found' using errcode = 'P0002'; end if;
  return v_qty;
end;
$$;
revoke all on function public.set_product_stock(uuid, integer) from public, anon;
grant execute on function public.set_product_stock(uuid, integer) to authenticated;

-- p_item: {"slug","title","description","condition","known_faults","price_kobo","negotiable",
--   "city_id","area_id","status"}
create function public.save_used_item(p_item_id uuid, p_item jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_status public.listing_status; v_current public.listing_status;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and deleted_at is null) then
    raise exception 'active account required' using errcode = '42501'; end if;
  if jsonb_typeof(p_item) is distinct from 'object' then
    raise exception 'item details required' using errcode = '22023'; end if;
  v_status := coalesce(p_item ->> 'status', 'draft')::public.listing_status;
  perform app_private.assert_owner_status(v_status);
  if p_item_id is null then
    insert into public.used_items(seller_id, slug, title, description, condition, known_faults, price_kobo,
      negotiable, city_id, area_id, status)
    values (v_uid, p_item ->> 'slug', trim(p_item ->> 'title'), coalesce(p_item ->> 'description', ''),
      (p_item ->> 'condition')::public.item_condition, coalesce(p_item ->> 'known_faults', ''),
      (p_item ->> 'price_kobo')::bigint, coalesce((p_item ->> 'negotiable')::boolean, false),
      (p_item ->> 'city_id')::uuid, (p_item ->> 'area_id')::uuid, v_status)
    returning id into v_id;
  else
    select status into v_current from public.used_items where id = p_item_id and seller_id = v_uid for update;
    if not found then raise exception 'item not found' using errcode = 'P0002'; end if;
    if v_current in ('reserved', 'sold') then
      raise exception 'an item in an order cannot be edited' using errcode = '22023'; end if;
    update public.used_items set title = coalesce(trim(p_item ->> 'title'), title),
      description = coalesce(p_item ->> 'description', description),
      known_faults = coalesce(p_item ->> 'known_faults', known_faults),
      price_kobo = coalesce((p_item ->> 'price_kobo')::bigint, price_kobo),
      negotiable = coalesce((p_item ->> 'negotiable')::boolean, negotiable),
      status = v_status, deleted_at = case when v_status = 'removed' then coalesce(deleted_at, now()) end
    where id = p_item_id returning id into v_id;
  end if;
  return v_id;
end;
$$;
revoke all on function public.save_used_item(uuid, jsonb) from public, anon;
grant execute on function public.save_used_item(uuid, jsonb) to authenticated;

-- ---------- Orders ----------

-- Internal: one order move for a known actor, with stock effects, event and notices.
create function app_private.apply_order_transition(p_order_id uuid, p_to public.order_status,
  p_actor public.trade_actor, p_reason text, p_metadata jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_row public.orders%rowtype; v_event uuid; v_line record;
begin
  select * into v_row from public.orders where id = p_order_id for update;
  if not found then raise exception 'order not found' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.order_transitions t where t.from_status = v_row.status
    and t.to_status = p_to and t.actor = p_actor) then
    raise exception 'invalid order transition' using errcode = '22023'; end if;
  if p_to = 'ready_for_pickup' and v_row.fulfilment <> 'pickup' then
    raise exception 'this order is for delivery' using errcode = '22023'; end if;
  if p_to = 'sent' and v_row.fulfilment <> 'delivery' then
    raise exception 'this order is for pickup' using errcode = '22023'; end if;
  if p_to = 'customer_confirmed' and p_actor = 'system' and
    (v_row.delivered_at is null or v_row.delivered_at > now() - interval '48 hours') then
    raise exception 'auto-confirm window not elapsed' using errcode = '22023'; end if;
  if p_to in ('disputed', 'resolved') and length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'case reason required' using errcode = '22023'; end if;

  if p_to = 'cancelled' then
    for v_line in select product_id, used_item_id, quantity from public.order_items where order_id = p_order_id loop
      if v_line.product_id is not null then
        update public.inventory set available_qty = available_qty + v_line.quantity,
          reserved_qty = reserved_qty - v_line.quantity where product_id = v_line.product_id;
      else
        update public.used_items set status = 'active' where id = v_line.used_item_id and status = 'reserved';
      end if;
    end loop;
  elsif p_to = 'delivered' then
    for v_line in select product_id, used_item_id, quantity from public.order_items where order_id = p_order_id loop
      if v_line.product_id is not null then
        update public.inventory set reserved_qty = reserved_qty - v_line.quantity
        where product_id = v_line.product_id;
      else
        update public.used_items set status = 'sold' where id = v_line.used_item_id;
      end if;
    end loop;
  end if;

  update public.orders set status = p_to,
    delivered_at = case when p_to = 'delivered' then now() else delivered_at end,
    closed_at = case when p_to in ('customer_confirmed', 'cancelled', 'resolved') then now() else closed_at end
  where id = p_order_id;
  insert into public.order_events(order_id, from_status, to_status, actor, actor_id, reason, metadata)
  values (p_order_id, v_row.status, p_to, p_actor, auth.uid(), p_reason, coalesce(p_metadata, '{}'::jsonb))
  returning id into v_event;
  perform app_private.enqueue_service_notice(v_row.buyer_id, 'order.' || p_to::text, p_order_id);
  perform app_private.enqueue_service_notice(v_row.seller_id, 'order.' || p_to::text, p_order_id);
  return v_event;
end;
$$;
revoke all on function app_private.apply_order_transition(uuid, public.order_status, public.trade_actor, text, jsonb)
from public, anon, authenticated;

-- p_items: [{"product_id":"…","quantity":2}] or [{"used_item_id":"…"}]; one seller per order.
create function public.create_order(p_items jsonb, p_fulfilment public.fulfilment_mode,
  p_address_id uuid, p_delivery_note text, p_idempotency_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_hash text; v_existing public.orders%rowtype;
  v_item jsonb; v_seller uuid; v_store uuid; v_store_row public.stores%rowtype; v_subtotal bigint := 0;
  v_product public.products%rowtype; v_used public.used_items%rowtype; v_qty integer; v_ref text;
  v_lines jsonb := '[]'::jsonb; v_line jsonb; v_delivery bigint := 0;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and deleted_at is null) then
    raise exception 'active account required' using errcode = '42501'; end if;
  if length(coalesce(p_idempotency_key, '')) not between 8 and 120 then
    raise exception 'idempotency key required' using errcode = '22023'; end if;
  v_hash := md5(coalesce(p_items::text, '') || '|' || coalesce(p_fulfilment::text, '') || '|' ||
    coalesce(p_address_id::text, '') || '|' || coalesce(p_delivery_note, ''));
  select * into v_existing from public.orders where buyer_id = v_uid and idempotency_key = p_idempotency_key;
  if found then
    if v_existing.input_hash <> v_hash then
      raise exception 'idempotency key reused with different input' using errcode = '22023'; end if;
    return v_existing.id;
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'between 1 and 30 items required' using errcode = '22023'; end if;
  if p_fulfilment is null then raise exception 'choose pickup or delivery' using errcode = '22023'; end if;

  -- Lock and reprice every line. Product rows are locked in id order to avoid deadlocks.
  for v_item in select value from jsonb_array_elements(p_items)
    order by coalesce(value ->> 'product_id', value ->> 'used_item_id') loop
    if (v_item ? 'product_id') = (v_item ? 'used_item_id') then
      raise exception 'each item needs a product_id or a used_item_id' using errcode = '22023'; end if;
    if v_item ? 'product_id' then
      v_qty := coalesce((v_item ->> 'quantity')::integer, 1);
      if v_qty not between 1 and 99 then raise exception 'quantity must be 1 to 99' using errcode = '22023'; end if;
      select p.* into v_product from public.products p where p.id = (v_item ->> 'product_id')::uuid
        and p.status = 'active' and p.deleted_at is null for update;
      if not found then raise exception 'product is not available' using errcode = 'P0002'; end if;
      select * into v_store_row from public.stores where id = v_product.store_id and status = 'active'
        and deleted_at is null;
      if not found then raise exception 'store is not open' using errcode = 'P0002'; end if;
      if v_seller is not null and (v_seller <> v_store_row.owner_id or v_store is distinct from v_store_row.id) then
        raise exception 'one store per order' using errcode = '22023'; end if;
      v_seller := v_store_row.owner_id; v_store := v_store_row.id;
      update public.inventory set available_qty = available_qty - v_qty, reserved_qty = reserved_qty + v_qty
      where product_id = v_product.id and available_qty >= v_qty;
      if not found then raise exception 'not enough stock for %', v_product.name using errcode = '23514'; end if;
      v_lines := v_lines || jsonb_build_object('product_id', v_product.id, 'name', v_product.name,
        'quantity', v_qty, 'unit', v_product.price_kobo);
      v_subtotal := v_subtotal + v_qty * v_product.price_kobo;
    else
      select * into v_used from public.used_items where id = (v_item ->> 'used_item_id')::uuid
        and status = 'active' and deleted_at is null for update;
      if not found then raise exception 'item is not available' using errcode = 'P0002'; end if;
      if v_seller is not null and (v_seller <> v_used.seller_id or v_store is not null) then
        raise exception 'one seller per order' using errcode = '22023'; end if;
      v_seller := v_used.seller_id;
      update public.used_items set status = 'reserved' where id = v_used.id;
      v_lines := v_lines || jsonb_build_object('used_item_id', v_used.id, 'name', v_used.title,
        'quantity', 1, 'unit', v_used.price_kobo);
      v_subtotal := v_subtotal + v_used.price_kobo;
    end if;
  end loop;
  if v_seller = v_uid then raise exception 'you cannot buy your own listing' using errcode = '22023'; end if;
  if app_private.is_blocked(v_uid, v_seller) then
    raise exception 'you cannot order from this seller' using errcode = '42501'; end if;

  if p_fulfilment = 'delivery' then
    if v_store is null or not v_store_row.offers_delivery then
      raise exception 'this seller does not deliver' using errcode = '22023'; end if;
    if not exists (select 1 from public.addresses where id = p_address_id and owner_id = v_uid and deleted_at is null) then
      raise exception 'delivery address not found' using errcode = 'P0002'; end if;
    v_delivery := v_store_row.delivery_fee_kobo;
  elsif v_store is not null and not v_store_row.offers_pickup then
    raise exception 'this store only delivers' using errcode = '22023';
  end if;

  v_ref := 'OR-' || to_char(now() at time zone 'Africa/Lagos', 'YYYY') || '-' ||
    lpad(nextval('public.order_reference_seq')::text, 6, '0');
  insert into public.orders(reference, buyer_id, seller_id, store_id, fulfilment, address_id, delivery_note,
    subtotal_kobo, delivery_fee_kobo, service_fee_kobo, total_kobo, pay_by, idempotency_key, input_hash)
  values (v_ref, v_uid, v_seller, v_store, p_fulfilment,
    case when p_fulfilment = 'delivery' then p_address_id end, nullif(trim(coalesce(p_delivery_note, '')), ''),
    v_subtotal, v_delivery, 0, v_subtotal + v_delivery, now() + interval '30 minutes', p_idempotency_key, v_hash)
  returning id into v_id;
  for v_line in select * from jsonb_array_elements(v_lines) loop
    insert into public.order_items(order_id, product_id, used_item_id, name_snapshot, quantity, unit_price_kobo)
    values (v_id, (v_line ->> 'product_id')::uuid, (v_line ->> 'used_item_id')::uuid, v_line ->> 'name',
      (v_line ->> 'quantity')::integer, (v_line ->> 'unit')::bigint);
  end loop;
  insert into public.order_events(order_id, from_status, to_status, actor, actor_id, reason)
  values (v_id, null, 'pending_payment', 'customer', v_uid, 'Order placed');
  return v_id;
end;
$$;
revoke all on function public.create_order(jsonb, public.fulfilment_mode, uuid, text, text) from public, anon;
grant execute on function public.create_order(jsonb, public.fulfilment_mode, uuid, text, text) to authenticated;

-- Parties move an order. disputed and resolved go through the Resolution Centre.
create function public.transition_order(p_order_id uuid, p_to public.order_status, p_reason text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_row public.orders%rowtype; v_actor public.trade_actor;
begin
  select * into v_row from public.orders where id = p_order_id and deleted_at is null for update;
  if not found then raise exception 'order not found' using errcode = 'P0002'; end if;
  if auth.uid() = v_row.buyer_id then v_actor := 'customer';
  elsif auth.uid() = v_row.seller_id then v_actor := 'provider';
  else raise exception 'order party required' using errcode = '42501'; end if;
  if p_to in ('disputed', 'resolved', 'refunded') then
    raise exception 'cases and refunds are handled by the Resolution Centre and payments' using errcode = '22023'; end if;
  return app_private.apply_order_transition(p_order_id, p_to, v_actor, p_reason);
end;
$$;
revoke all on function public.transition_order(uuid, public.order_status, text) from public, anon;
grant execute on function public.transition_order(uuid, public.order_status, text) to authenticated;

-- Cron: cancel unpaid orders after 30 minutes, and confirm delivered orders after 48 hours.
create function public.advance_orders() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_row record; v_count integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user <> 'postgres' then
    raise exception 'service role required' using errcode = '42501'; end if;
  for v_row in select id from public.orders where status = 'pending_payment' and pay_by <= now()
    order by pay_by limit 200 for update skip locked loop
    perform app_private.apply_order_transition(v_row.id, 'cancelled', 'system', 'Payment not received in 30 minutes');
    v_count := v_count + 1;
  end loop;
  for v_row in select id from public.orders where status = 'delivered'
    and delivered_at <= now() - interval '48 hours' order by delivered_at limit 200 for update skip locked loop
    perform app_private.apply_order_transition(v_row.id, 'customer_confirmed', 'system', 'No problem reported in 48 hours');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.advance_orders() from public, anon, authenticated;
grant execute on function public.advance_orders() to service_role;
select cron.schedule('proximart-advance-orders', '*/5 * * * *', 'select public.advance_orders()');
