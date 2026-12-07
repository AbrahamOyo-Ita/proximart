begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- Actors: C buyer, S store owner, O rental/space owner, F finance, R resolution,
-- X unrelated, P professional, A admin.
insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at)
select ('a6000000-0000-4000-8000-00000000000'||n)::uuid,'00000000-0000-0000-0000-000000000000',
  'authenticated','authenticated','b6-actor-'||n||'@example.invalid','',now()
from generate_series(1,8) n;
insert into public.staff_roles(user_id,role) values
('a6000000-0000-4000-8000-000000000004','finance'),
('a6000000-0000-4000-8000-000000000005','resolution'),
('a6000000-0000-4000-8000-000000000008','admin');

create function pg_temp.act_as(p_user text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',p_user,true),
    set_config('request.jwt.claim.role','authenticated',true);
$$;
-- Edge Functions call service entry points with the service-role claim.
create function pg_temp.as_service() returns void language sql as $$
  select set_config('request.jwt.claim.sub','',true), set_config('request.jwt.claim.role','service_role',true);
$$;
create temp table b6(name text primary key, id uuid);
grant select,insert on b6 to anon,authenticated;
create temp table b6v(name text primary key, v jsonb);
grant select,insert on b6v to anon,authenticated;

-- ---------- Store, product and order ----------
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000002');
insert into b6 select 'store',public.save_store(null,jsonb_build_object('slug','b6-shop','name','B6 Lamp Shop',
  'city_id',(select id from public.cities where slug='calabar'),'area_id',(select id from public.areas where slug='marian'),
  'delivery_fee_kobo',50000,'offers_delivery',true,'status','active'));
insert into b6 select 'lamp',public.save_product((select id from b6 where name='store'),null,
  '{"slug":"b6-lamp","name":"Reading lamp","price_kobo":500000,"status":"active","stock":3}'::jsonb);
select throws_ok($$select public.save_product((select id from b6 where name='store'),null,
  '{"slug":"b6-bad","name":"Bad","price_kobo":500000,"status":"sold"}'::jsonb)$$,'22023',null,
  'owners cannot set system statuses');

select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
insert into b6 select 'order1',public.create_order(jsonb_build_array(jsonb_build_object('product_id',
  (select id from b6 where name='lamp'),'quantity',2)),'pickup',null,null,'b6-order-0001');
select is(public.create_order(jsonb_build_array(jsonb_build_object('product_id',(select id from b6 where name='lamp'),
  'quantity',2)),'pickup',null,null,'b6-order-0001'),(select id from b6 where name='order1'),'order creation is idempotent');
select throws_ok($$select public.create_order(jsonb_build_array(jsonb_build_object('product_id',
  (select id from b6 where name='lamp'),'quantity',1)),'pickup',null,null,'b6-order-0001')$$,'22023',
  'idempotency key reused with different input','a reused key with other input fails');
select throws_ok($$select public.create_order(jsonb_build_array(jsonb_build_object('product_id',
  (select id from b6 where name='lamp'),'quantity',5)),'pickup',null,null,'b6-order-toomany')$$,'23514',null,
  'cannot order more than the stock');
select is((select total_kobo from public.orders where id=(select id from b6 where name='order1')),1000000::bigint,
  'order is priced on the server');
select is((select available_qty||'/'||reserved_qty from public.inventory where product_id=(select id from b6 where name='lamp')),
  '1/2','stock is reserved');
select throws_ok($$select public.transition_order((select id from b6 where name='order1'),'confirmed')$$,'22023',
  'invalid order transition','buyer cannot confirm for the seller');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000006');
select is((select count(*)::integer from public.orders),0,'unrelated user cannot see the order');

-- ---------- Payments ----------
select throws_ok($$select public.create_payment_intent('a6000000-0000-4000-8000-000000000001','order',
  (select id from b6 where name='order1'),'b6-pay-client')$$,'42501',null,'clients cannot create payment intents');
select throws_ok($$insert into public.payments(reference,payer_id,transaction_kind,order_id,amount_kobo,status,idempotency_key)
  values('PM-2026-999999','a6000000-0000-4000-8000-000000000006','order',(select id from b6 where name='order1'),1,'successful','b6-fake-pay')$$,
  '42501',null,'clients cannot write payments');
select throws_ok($$select count(*) from public.webhook_events$$,'42501',null,'clients cannot read webhook events');
reset role;
select pg_temp.as_service();

-- Shared device and card signals between buyer C and seller S, recorded before C reviews S.
select public.record_device_fingerprint('a6000000-0000-4000-8000-000000000001',repeat('ab',32));
select public.record_device_fingerprint('a6000000-0000-4000-8000-000000000002',repeat('ab',32));

insert into b6v select 'pay1',public.create_payment_intent('a6000000-0000-4000-8000-000000000001','order',
  (select id from b6 where name='order1'),'b6-pay-0001');
select is((select (v->>'amount_kobo')::bigint from b6v where name='pay1'),1000000::bigint,'intent uses the order total');
select is(public.create_payment_intent('a6000000-0000-4000-8000-000000000001','order',
  (select id from b6 where name='order1'),'b6-pay-0001')->>'payment_id',(select v->>'payment_id' from b6v where name='pay1'),
  'intent is idempotent');
select is(public.mark_payment_initialised((select (v->>'payment_id')::uuid from b6v where name='pay1'),true),
  'pending'::public.payment_status,'checkout opened');
select is(public.apply_payment_result((select v->>'reference' from b6v where name='pay1'),'successful',1000000,'NGN',
  'PSK-B6-1','card','SIG-SHARED','4081'),'successful'::public.payment_status,'verified payment is applied');
select is(public.apply_payment_result((select v->>'reference' from b6v where name='pay1'),'failed',1000000,'NGN',
  'PSK-B6-1'),'successful'::public.payment_status,'a late failure after success changes nothing');
select is((select status from public.orders where id=(select id from b6 where name='order1')),
  'awaiting_seller'::public.order_status,'paid order goes to the seller');
select ok(public.record_webhook_event('paystack','b6-evt-1','charge.success',true,'hash1','{}'::jsonb),'new webhook stored');
select ok(not public.record_webhook_event('paystack','b6-evt-1','charge.success',true,'hash1','{}'::jsonb),
  'duplicate webhook rejected');

set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
select throws_ok($$select card_signature from public.payments$$,'42501',null,'card signatures are not readable by clients');
select is((select count(*)::integer from public.payments),1,'payer sees their payment');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000002');
select is((select count(*)::integer from public.payments),1,'seller sees the verified payment');
select throws_ok($$select public.transition_order((select id from b6 where name='order1'),'sent')$$,'22023',null,
  'cannot skip preparing');
select lives_ok($$select public.transition_order((select id from b6 where name='order1'),'confirmed')$$,'seller confirms');
select lives_ok($$select public.transition_order((select id from b6 where name='order1'),'preparing')$$,'seller prepares');
select throws_ok($$select public.transition_order((select id from b6 where name='order1'),'sent')$$,'22023',
  'this order is for pickup','pickup orders are not sent');
select lives_ok($$select public.transition_order((select id from b6 where name='order1'),'ready_for_pickup')$$,'ready');
select lives_ok($$select public.transition_order((select id from b6 where name='order1'),'delivered')$$,'handed over');
select is((select available_qty||'/'||reserved_qty from public.inventory where product_id=(select id from b6 where name='lamp')),
  '1/0','delivered units leave the reservation');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
select lives_ok($$select public.transition_order((select id from b6 where name='order1'),'customer_confirmed')$$,
  'buyer confirms');
select lives_ok($$select public.get_or_create_conversation('order',(select id from b6 where name='order1'),
  'a6000000-0000-4000-8000-000000000002')$$,'buyer and seller can chat about the order');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000006');
select throws_ok($$select public.get_or_create_conversation('order',(select id from b6 where name='order1'),
  'a6000000-0000-4000-8000-000000000002')$$,'42501',null,'outsiders cannot open an order chat');

-- S pays X with the same card, so the card signal exists for C's review of S.
select pg_temp.act_as('a6000000-0000-4000-8000-000000000006');
insert into b6 select 'used',public.save_used_item(null,jsonb_build_object('slug','b6-used-fan','title','Standing fan',
  'condition','good','price_kobo',800000,'city_id',(select id from public.cities where slug='calabar'),
  'area_id',(select id from public.areas where slug='marian'),'status','active'));
select pg_temp.act_as('a6000000-0000-4000-8000-000000000002');
insert into b6 select 'order_used',public.create_order(jsonb_build_array(jsonb_build_object('used_item_id',
  (select id from b6 where name='used'))),'pickup',null,null,'b6-order-used');
select is((select status from public.used_items where id=(select id from b6 where name='used')),
  'reserved'::public.listing_status,'a used item is reserved by its order');
reset role;
select pg_temp.as_service();
insert into b6v select 'pay_used',public.create_payment_intent('a6000000-0000-4000-8000-000000000002','order',
  (select id from b6 where name='order_used'),'b6-pay-used');
select public.apply_payment_result((select v->>'reference' from b6v where name='pay_used'),'successful',800000,'NGN',
  'PSK-B6-USED','card','SIG-SHARED','4081');

set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
insert into b6 select 'review1',public.submit_review('order',(select id from b6 where name='order1'),
  '{"overall":5,"quality":5,"communication":5,"punctuality":5,"value":5}'::jsonb,'Bright lamp, quick pickup.');
select is((select store_id from public.reviews where id=(select id from b6 where name='review1')),
  (select id from b6 where name='store'),'order review is linked to the store');
select throws_ok($$select public.submit_review('order',(select id from b6 where name='order1'),
  '{"overall":5,"quality":5,"communication":5,"punctuality":5,"value":5}'::jsonb)$$,'23505',
  'you have already reviewed this order','second order review fails');
reset role;
select pg_temp.as_service();
select is((select count(*)::integer from public.fraud_flags where subject_user_id='a6000000-0000-4000-8000-000000000002'
  and rule_code in ('review_shared_device','review_shared_card')),2,'shared device and card are flagged');
select is((select is_new_provider from public.integrity_scores where subject_user_id='a6000000-0000-4000-8000-000000000002'),
  true,'sellers get an integrity record and start as new providers');

set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000006');
select is(public.set_review_helpful((select id from b6 where name='review1'),true),1,'helpful vote counts');
select is(public.set_review_helpful((select id from b6 where name='review1'),true),1,'voting twice counts once');
select is(public.set_review_helpful((select id from b6 where name='review1'),false),0,'vote can be withdrawn');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
select throws_ok($$select public.set_review_helpful((select id from b6 where name='review1'),true)$$,'42501',null,
  'authors cannot vote on their own review');
reset role;
select pg_temp.as_service();

-- ---------- Settlement and payout ----------
select ok(public.schedule_settlements() >= 1,'settlements are scheduled');
select is((select gross_kobo||'/'||commission_kobo||'/'||amount_kobo from public.settlements
  where order_id=(select id from b6 where name='order1')),'1000000/30000/970000','store commission is 3 percent');
select is((select count(*)::integer from public.claim_due_settlements(50) where payee_id='a6000000-0000-4000-8000-000000000002'),
  0,'no payout without a verified account');
insert into b6 select 'acct1',public.set_payout_account('a6000000-0000-4000-8000-000000000002','058','1234','B6 Seller','RCP_b6_1');
create temp table b6_claimed as select * from public.claim_due_settlements(50)
  where payee_id='a6000000-0000-4000-8000-000000000002';
select is((select count(*)::integer from b6_claimed),1,'verified account receives the due payout');
select is(public.apply_settlement_result((select settlement_id from b6_claimed),'paid','TRF_b6_1'),
  'paid'::public.settlement_status,'transfer result recorded');
select is((select count(*)::integer from public.audit_logs where table_name='settlements'
  and record_id=(select settlement_id from b6_claimed)),1,'settlement payout is audited');
select public.set_payout_account('a6000000-0000-4000-8000-000000000002','044','9876','B6 Seller','RCP_b6_2');
select ok((select hold_until > now() + interval '23 hours' from public.payout_accounts
  where owner_id='a6000000-0000-4000-8000-000000000002' and active),'changing the payout account holds payouts for 24 hours');
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000002');
select throws_ok($$select recipient_code from public.payout_accounts$$,'42501',null,'recipient codes are not client-readable');
reset role;
select pg_temp.as_service();

-- ---------- Unpaid expiry, cancellation refunds and the refund cap ----------
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
insert into b6 select 'order2',public.create_order(jsonb_build_array(jsonb_build_object('product_id',
  (select id from b6 where name='lamp'),'quantity',1)),'pickup',null,null,'b6-order-0002');
reset role;
select pg_temp.as_service();
update public.orders set pay_by=now()-interval '1 minute' where id=(select id from b6 where name='order2');
select public.advance_orders();
select is((select status from public.orders where id=(select id from b6 where name='order2')),
  'cancelled'::public.order_status,'unpaid order is cancelled');
select is((select available_qty from public.inventory where product_id=(select id from b6 where name='lamp')),1,
  'cancelled order releases its stock');
select throws_ok($$select public.create_payment_intent('a6000000-0000-4000-8000-000000000001','order',
  (select id from b6 where name='order2'),'b6-pay-0002')$$,'22023','this order can no longer be paid',
  'an expired order cannot be paid');

set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
insert into b6 select 'order3',public.create_order(jsonb_build_array(jsonb_build_object('product_id',
  (select id from b6 where name='lamp'),'quantity',1)),'pickup',null,null,'b6-order-0003');
reset role;
select pg_temp.as_service();
insert into b6v select 'pay3',public.create_payment_intent('a6000000-0000-4000-8000-000000000001','order',
  (select id from b6 where name='order3'),'b6-pay-0003');
select public.apply_payment_result((select v->>'reference' from b6v where name='pay3'),'successful',500000,'NGN','PSK-B6-3');
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
select lives_ok($$select public.transition_order((select id from b6 where name='order3'),'cancelled','Changed my mind')$$,
  'buyer cancels a paid order');
reset role;
select pg_temp.as_service();
select is((select status::text||'/'||source::text from public.refunds
  where payment_id=(select (v->>'payment_id')::uuid from b6v where name='pay3')),
  'approved/customer_cancellation','full refund under the limit is approved automatically');
select throws_ok($$select app_private.create_refund((select (v->>'payment_id')::uuid from b6v where name='pay3'),1,
  'failed_fulfilment','One kobo more than was paid',null,null,'b6-over')$$,'23514','refunds would exceed the payment',
  'a payment can never be refunded beyond its amount');
create temp table b6_refunds as select * from public.claim_refunds(20);
select is((select count(*)::integer from b6_refunds where amount_kobo=500000),1,'refund worker claims the refund');
select is(public.apply_refund_result((select refund_id from b6_refunds where amount_kobo=500000),'succeeded','RFD_b6_3'),
  'succeeded'::public.refund_status,'refund result applied');
select is((select status::text||'/'||refunded_kobo from public.payments where id=(select (v->>'payment_id')::uuid from b6v where name='pay3')),
  'refunded/500000','payment shows the refund');
select is((select status from public.orders where id=(select id from b6 where name='order3')),
  'refunded'::public.order_status,'cancelled order becomes refunded');

-- Amount mismatch never marks a payment successful.
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
insert into b6 select 'order4',public.create_order(jsonb_build_array(jsonb_build_object('product_id',
  (select id from b6 where name='lamp'),'quantity',1)),'pickup',null,null,'b6-order-0004');
reset role;
select pg_temp.as_service();
insert into b6v select 'pay4',public.create_payment_intent('a6000000-0000-4000-8000-000000000001','order',
  (select id from b6 where name='order4'),'b6-pay-0004');
select is(public.apply_payment_result((select v->>'reference' from b6v where name='pay4'),'successful',499999,'NGN','PSK-B6-4'),
  'failed'::public.payment_status,'amount mismatch fails the payment');
select is((select count(*)::integer from public.fraud_flags where subject_user_id='a6000000-0000-4000-8000-000000000001'
  and rule_code='payment_amount_mismatch'),1,'mismatch is flagged for Finance');

-- ---------- Order dispute, decision and Finance approval ----------
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000002');
select public.set_product_stock((select id from b6 where name='lamp'),5);
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
insert into b6 select 'order5',public.create_order(jsonb_build_array(jsonb_build_object('product_id',
  (select id from b6 where name='lamp'),'quantity',1)),'pickup',null,null,'b6-order-0005');
reset role;
select pg_temp.as_service();
insert into b6v select 'pay5',public.create_payment_intent('a6000000-0000-4000-8000-000000000001','order',
  (select id from b6 where name='order5'),'b6-pay-0005');
select public.apply_payment_result((select v->>'reference' from b6v where name='pay5'),'successful',500000,'NGN','PSK-B6-5');
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000002');
select public.transition_order((select id from b6 where name='order5'),'confirmed');
select public.transition_order((select id from b6 where name='order5'),'preparing');
select public.transition_order((select id from b6 where name='order5'),'ready_for_pickup');
select public.transition_order((select id from b6 where name='order5'),'delivered');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
insert into b6 select 'dispute',public.open_dispute('order',(select id from b6 where name='order5'),
  'product_not_as_described','full_refund','The lamp flickers and the switch is broken out of the box.','b6-case-0001');
select is((select status::text||'/'||settlement_hold from public.orders where id=(select id from b6 where name='order5')),
  'disputed/true','case freezes the order settlement');
select throws_ok($$select public.open_dispute('order',(select id from b6 where name='order5'),'product_not_as_described',
  'full_refund','Second case for the same order should not open.','b6-case-0002')$$,'23505','this order already has a case',
  'one case per order');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000008');
select public.assign_dispute((select id from b6 where name='dispute'),'a6000000-0000-4000-8000-000000000005',
  'Assigning the lamp case to Resolution');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000002');
select public.respond_dispute((select id from b6 where name='dispute'),
  'The lamp worked when it left the shop; I can test it again in store.');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000005');
select lives_ok($$select public.decide_dispute((select id from b6 where name='dispute'),'full_refund',500000,(-5)::smallint,
  'Photos show a broken switch on delivery; the buyer gets a full refund.')$$,'officer decides with a refund');
reset role;
select pg_temp.as_service();
select is((select status from public.orders where id=(select id from b6 where name='order5')),
  'resolved'::public.order_status,'order is resolved by the decision');
select is((select payment_id from public.refund_requests where dispute_id=(select id from b6 where name='dispute')),
  (select (v->>'payment_id')::uuid from b6v where name='pay5'),'refund request is linked to the verified payment');
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000005');
select throws_ok($$select public.decide_refund_request((select id from public.refund_requests
  where dispute_id=(select id from b6 where name='dispute')),'approved','Resolution cannot approve money')$$,'42501',null,
  'only Finance approves refund requests');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000004');
select lives_ok($$select public.decide_refund_request((select id from public.refund_requests
  where dispute_id=(select id from b6 where name='dispute')),'approved','Decision checked against photos')$$,
  'Finance approves the refund request');
reset role;
select pg_temp.as_service();
select is((select status::text||'/'||source::text from public.refunds
  where payment_id=(select (v->>'payment_id')::uuid from b6v where name='pay5')),'approved/resolution_decision',
  'approval creates the refund');
select is((select count(*)::integer from public.settlements where order_id=(select id from b6 where name='order5')),0,
  'no settlement while the case is open');

-- ---------- Rentals ----------
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000003');
insert into b6 select 'camera',public.save_rental_item(null,jsonb_build_object('slug','b6-camera','title','Camera kit',
  'category','camera','city_id',(select id from public.cities where slug='calabar'),
  'area_id',(select id from public.areas where slug='marian'),'daily_kobo',1000000,'deposit_kobo',2000000,'status','active'));
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
select throws_ok($$select public.create_rental_booking((select id from b6 where name='camera'),
  (now() at time zone 'Africa/Lagos')::date+2,(now() at time zone 'Africa/Lagos')::date+4,'b6-rent-0001')$$,'0A000',
  'rentals are not open yet','rentals stay behind their flag');
reset role;
select pg_temp.as_service();
update public.feature_flags set enabled=true where key in ('rentals','spaces') and city_id is null;
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
insert into b6 select 'rent1',public.create_rental_booking((select id from b6 where name='camera'),
  (now() at time zone 'Africa/Lagos')::date+2,(now() at time zone 'Africa/Lagos')::date+4,'b6-rent-0001');
select is((select fee_kobo||'/'||deposit_kobo||'/'||total_kobo from public.rental_bookings where id=(select id from b6 where name='rent1')),
  '2000000/2000000/4000000','rental is priced from the listing');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000006');
insert into b6 select 'rent2',public.create_rental_booking((select id from b6 where name='camera'),
  (now() at time zone 'Africa/Lagos')::date+3,(now() at time zone 'Africa/Lagos')::date+5,'b6-rent-0002');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000003');
select lives_ok($$select public.transition_rental((select id from b6 where name='rent1'),'approved')$$,'owner approves');
select throws_ok($$select public.transition_rental((select id from b6 where name='rent2'),'approved')$$,'23P01',null,
  'overlapping approval is refused');
reset role;
select pg_temp.as_service();
insert into b6v select 'payr',public.create_payment_intent('a6000000-0000-4000-8000-000000000001','rental',
  (select id from b6 where name='rent1'),'b6-pay-rent1');
select public.apply_payment_result((select v->>'reference' from b6v where name='payr'),'successful',4000000,'NGN','PSK-B6-R1');
select is((select status from public.rental_bookings where id=(select id from b6 where name='rent1')),
  'paid'::public.rental_status,'paid rental');
insert into storage.objects(bucket_id,name,owner_id,metadata) values
('handover-evidence','a6000000-0000-4000-8000-000000000003/a6600000-0000-4000-8000-000000000001.jpg',
 'a6000000-0000-4000-8000-000000000003','{"size":1000,"mimetype":"image/jpeg"}'),
('handover-evidence','a6000000-0000-4000-8000-000000000001/a6600000-0000-4000-8000-000000000002.jpg',
 'a6000000-0000-4000-8000-000000000001','{"size":1000,"mimetype":"image/jpeg"}'),
('handover-evidence','a6000000-0000-4000-8000-000000000003/a6600000-0000-4000-8000-000000000003.jpg',
 'a6000000-0000-4000-8000-000000000003','{"size":1000,"mimetype":"image/jpeg"}');
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000003');
select throws_ok($$select public.transition_rental((select id from b6 where name='rent1'),'handed_over')$$,'22023',
  'add handover photos before handing over','handover needs the owner''s photos');
select public.add_handover_evidence('rental',(select id from b6 where name='rent1'),'handover',
  '[{"storage_path":"a6000000-0000-4000-8000-000000000003/a6600000-0000-4000-8000-000000000001.jpg","mime_type":"image/jpeg","size_bytes":1000}]'::jsonb);
select lives_ok($$select public.transition_rental((select id from b6 where name='rent1'),'handed_over')$$,'owner hands over');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
select public.add_handover_evidence('rental',(select id from b6 where name='rent1'),'handover',
  '[{"storage_path":"a6000000-0000-4000-8000-000000000001/a6600000-0000-4000-8000-000000000002.jpg","mime_type":"image/jpeg","size_bytes":1000}]'::jsonb);
select lives_ok($$select public.transition_rental((select id from b6 where name='rent1'),'active')$$,'renter confirms receipt');
select is((select count(*)::integer from storage.objects where bucket_id='handover-evidence'),2,
  'renter can read both sides'' handover photos');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000006');
select is((select count(*)::integer from storage.objects where bucket_id='handover-evidence'),0,
  'outsiders cannot read handover photos');
select throws_ok($$select public.add_handover_evidence('rental',(select id from b6 where name='rent1'),'return','[]'::jsonb)$$,
  '42501',null,'outsiders cannot add evidence');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000003');
select public.add_handover_evidence('rental',(select id from b6 where name='rent1'),'return',
  '[{"storage_path":"a6000000-0000-4000-8000-000000000003/a6600000-0000-4000-8000-000000000003.jpg","mime_type":"image/jpeg","size_bytes":1000}]'::jsonb);
select lives_ok($$select public.transition_rental((select id from b6 where name='rent1'),'returned')$$,'owner confirms return');
select throws_ok($$select public.submit_deposit_claim('rental',(select id from b6 where name='rent1'),
  '[{"label":"Lost camera","amount_kobo":2000001}]'::jsonb,'Claim above the deposit')$$,'22023',null,
  'claims cannot exceed the deposit');
insert into b6 select 'claim',public.submit_deposit_claim('rental',(select id from b6 where name='rent1'),
  '[{"label":"Scratched lens hood","amount_kobo":500000}]'::jsonb,'Hood scratched, photos attached');
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
select lives_ok($$select public.accept_deposit_claim((select id from b6 where name='claim'))$$,'renter accepts the claim');
reset role;
select pg_temp.as_service();
select is((select status from public.rental_bookings where id=(select id from b6 where name='rent1')),
  'completed'::public.rental_status,'rental completes');
select is((select amount_kobo||'/'||status::text||'/'||source::text from public.refunds
  where payment_id=(select (v->>'payment_id')::uuid from b6v where name='payr')),'1500000/approved/deposit_return',
  'unclaimed deposit is returned automatically');
select public.schedule_settlements();
select is((select gross_kobo||'/'||commission_kobo||'/'||amount_kobo from public.settlements
  where rental_booking_id=(select id from b6 where name='rent1')),'2500000/100000/2400000',
  'rental payout is fee plus claim, less 5 percent of the fee');

-- ---------- Spaces ----------
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000003');
insert into b6 select 'hall',public.save_space(null,jsonb_build_object('slug','b6-hall','name','Garden hall',
  'space_type','event_hall','city_id',(select id from public.cities where slug='calabar'),
  'area_id',(select id from public.areas where slug='marian'),'capacity',80,'price_per_day_kobo',3000000,
  'caution_kobo',1000000,'instant_book',true,'status','active'));
select pg_temp.act_as('a6000000-0000-4000-8000-000000000001');
insert into b6 select 'stay',public.create_space_booking((select id from b6 where name='hall'),
  (now() at time zone 'Africa/Lagos')::date+3,(now() at time zone 'Africa/Lagos')::date+4,40,'b6-space-0001');
select is((select status from public.space_bookings where id=(select id from b6 where name='stay')),
  'approved'::public.space_booking_status,'instant book is approved at once');
reset role;
select pg_temp.as_service();
insert into b6v select 'pays',public.create_payment_intent('a6000000-0000-4000-8000-000000000001','space_booking',
  (select id from b6 where name='stay'),'b6-pay-space');
select public.apply_payment_result((select v->>'reference' from b6v where name='pays'),'successful',4000000,'NGN','PSK-B6-S1');
select is((select status from public.space_bookings where id=(select id from b6 where name='stay')),
  'confirmed'::public.space_booking_status,'paid space booking is confirmed');
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000003');
select lives_ok($$select public.transition_space((select id from b6 where name='stay'),'cancelled','Hall flooded')$$,
  'owner cancels');
reset role;
select pg_temp.as_service();
select is((select amount_kobo||'/'||source::text from public.refunds
  where payment_id=(select (v->>'payment_id')::uuid from b6v where name='pays')),'4000000/provider_cancellation',
  'owner cancellation refunds in full');
select is((select status from public.refunds where payment_id=(select (v->>'payment_id')::uuid from b6v where name='pays')),
  'requested'::public.refund_status,'refunds above the auto limit wait for Finance');

-- ---------- Service booking payment ----------
insert into public.professional_profiles(id,owner_id,display_name,slug,city_id,base_area_id,status)
values('a6100000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000007','B6 Pro','b6-pro',
 (select id from public.cities where slug='calabar'),(select id from public.areas where slug='marian'),'active');
insert into public.addresses(id,owner_id,area_id,label,line) values
('a6200000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001',
 (select id from public.areas where slug='marian'),'Home','6 Payment Street');
insert into public.service_requests(id,customer_id,category_id,description,area_id,status,idempotency_key,input_hash)
values('a6300000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001',
  (select id from public.service_categories where slug='electrician'),'Fix the faulty socket in the parlour please.',
  (select id from public.areas where slug='marian'),'selected','b6-request-1','fixture');
insert into public.quotations(id,request_id,professional_id,proposed_window,status,total_kobo,idempotency_key,input_hash)
values('a6400000-0000-4000-8000-000000000001','a6300000-0000-4000-8000-000000000001','a6100000-0000-4000-8000-000000000001',
  tstzrange(now()+interval '2 days',now()+interval '2 days 2 hours','[)'),'accepted',1500000,'b6-quote-1','fixture');
insert into public.bookings(id,customer_id,professional_id,request_id,quotation_id,quote_snapshot,scheduled_window,
  address_id,payment_mode,amount_kobo,deposit_kobo,accept_idempotency_key)
values('a6500000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001','a6100000-0000-4000-8000-000000000001',
  'a6300000-0000-4000-8000-000000000001','a6400000-0000-4000-8000-000000000001','{}'::jsonb,
  tstzrange(now()+interval '2 days',now()+interval '2 days 2 hours','[)'),'a6200000-0000-4000-8000-000000000001',
  'pay_full',1500000,0,'b6-accept-1');
insert into b6v select 'payb',public.create_payment_intent('a6000000-0000-4000-8000-000000000001','booking',
  'a6500000-0000-4000-8000-000000000001','b6-pay-booking');
select public.apply_payment_result((select v->>'reference' from b6v where name='payb'),'successful',1500000,'NGN','PSK-B6-B1');
select is((select payment_state from public.bookings where id='a6500000-0000-4000-8000-000000000001'),
  'paid'::public.booking_payment_state,'verified payment marks the booking paid');
set local role authenticated;
select pg_temp.act_as('a6000000-0000-4000-8000-000000000007');
select lives_ok($$select public.booking_transition('a6500000-0000-4000-8000-000000000001','cancelled',
  'Cannot make it on that day')$$,'provider can now cancel a paid booking');
reset role;
select pg_temp.as_service();
select is((select status::text||'/'||source::text from public.refunds
  where payment_id=(select (v->>'payment_id')::uuid from b6v where name='payb')),'approved/provider_cancellation',
  'provider cancellation refunds the customer automatically');

-- ---------- Coverage ----------
select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r' and not c.relrowsecurity),0,'every public table has RLS');
select ok(not has_table_privilege('authenticated','public.orders','UPDATE'),'clients cannot update orders');
select ok(not has_table_privilege('authenticated','public.refunds','INSERT'),'clients cannot create refunds');
select ok(not has_table_privilege('authenticated','public.settlements','INSERT'),'clients cannot create settlements');
select ok(not has_table_privilege('authenticated','public.inventory','UPDATE'),'clients cannot change stock directly');
select ok(not has_function_privilege('authenticated','public.apply_payment_result(text,public.payment_status,bigint,text,text,text,text,text,text)','EXECUTE'),
  'clients cannot apply payment results');

select * from finish();
rollback;
