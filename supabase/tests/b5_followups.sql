begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- Actors: C customer, P provider (Calabar), CM Calabar City Manager, UM Uyo City Manager,
-- V verification officer, R1-R3 reviewers whose accounts were created this week, X unrelated.
insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at)
select ('f5000000-0000-4000-8000-00000000000'||n)::uuid,'00000000-0000-0000-0000-000000000000',
  'authenticated','authenticated','b5f-actor-'||n||'@example.invalid','',now()
from generate_series(1,9) n;
insert into public.staff_roles(user_id,role,city_id) values
('f5000000-0000-4000-8000-000000000003','city_manager',(select id from public.cities where slug='calabar')),
('f5000000-0000-4000-8000-000000000004','city_manager',(select id from public.cities where slug='uyo')),
('f5000000-0000-4000-8000-000000000005','verification',null);
insert into public.addresses(id,owner_id,area_id,label,line)
select ('f5200000-0000-4000-8000-00000000000'||n)::uuid,
  case when n<=2 then 'f5000000-0000-4000-8000-000000000001' else ('f5000000-0000-4000-8000-00000000000'||(n+3))::uuid end,
  (select id from public.areas where slug='marian'),'Home '||n,n||' Follow-up Street'
from generate_series(1,5) n;
insert into public.professional_profiles(id,owner_id,display_name,slug,city_id,base_area_id,status)
values('f5100000-0000-4000-8000-000000000001','f5000000-0000-4000-8000-000000000002',
 'Follow-up Professional','b5f-pro',(select id from public.cities where slug='calabar'),
 (select id from public.areas where slug='marian'),'active');
insert into public.portfolio_items(id,professional_id,storage_path,caption)
values('f5800000-0000-4000-8000-000000000001','f5100000-0000-4000-8000-000000000001',
 'f5000000-0000-4000-8000-000000000002/f5800000-0000-4000-8000-000000000001.jpg','Old kitchen job');
-- Three completed bookings for R1-R3 (customers 6, 7, 8 with addresses 3, 4, 5).
insert into public.service_requests(id,customer_id,category_id,description,area_id,status,idempotency_key,input_hash)
select ('f5300000-0000-4000-8000-00000000000'||n)::uuid,('f5000000-0000-4000-8000-00000000000'||(n+5))::uuid,
  (select id from public.service_categories where slug='electrician'),
  'Repair the wiring and inspect the kitchen circuit board.',(select id from public.areas where slug='marian'),
  'completed','b5f-request-'||n,'fixture'
from generate_series(1,3) n;
insert into public.quotations(id,request_id,professional_id,proposed_window,status,total_kobo,idempotency_key,input_hash)
select ('f5400000-0000-4000-8000-00000000000'||n)::uuid,('f5300000-0000-4000-8000-00000000000'||n)::uuid,
  'f5100000-0000-4000-8000-000000000001',tstzrange(now()-interval '3 days',now()-interval '2 days','[)'),
  'accepted',20000,'b5f-quote-'||n,'fixture'
from generate_series(1,3) n;
insert into public.bookings(id,customer_id,professional_id,request_id,quotation_id,quote_snapshot,
  scheduled_window,address_id,payment_mode,amount_kobo,deposit_kobo,accept_idempotency_key,status,
  work_completed_at,closed_at)
select ('f5500000-0000-4000-8000-00000000000'||n)::uuid,('f5000000-0000-4000-8000-00000000000'||(n+5))::uuid,
  'f5100000-0000-4000-8000-000000000001',('f5300000-0000-4000-8000-00000000000'||n)::uuid,
  ('f5400000-0000-4000-8000-00000000000'||n)::uuid,'{}'::jsonb,
  tstzrange(now()-interval '3 days',now()-interval '2 days','[)'),
  ('f5200000-0000-4000-8000-00000000000'||(n+2))::uuid,'pay_on_completion',20000,0,'b5f-accept-'||n,
  'customer_confirmed',now()-interval '1 day',now()-interval '1 day' + n * interval '1 minute'
from generate_series(1,3) n;
insert into storage.objects(bucket_id,name,owner_id,metadata) values
('verification-docs','f5000000-0000-4000-8000-000000000003/f5600000-0000-4000-8000-000000000001.jpg',
 'f5000000-0000-4000-8000-000000000003','{"size":1000,"mimetype":"image/jpeg"}');

create function pg_temp.act_as(p_user text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',p_user,true),
    set_config('request.jwt.claim.role','authenticated',true);
$$;
create temp table b5f_ids(name text primary key, id uuid);
grant select,insert on b5f_ids to anon,authenticated;

-- ---------- Blocking, unblocking and removing owner rows ----------
set local role authenticated;
select pg_temp.act_as('f5000000-0000-4000-8000-000000000001');
select lives_ok($$select public.block_user('f5000000-0000-4000-8000-000000000002')$$,'customer blocks the provider');
select ok(app_private.is_blocked('f5000000-0000-4000-8000-000000000001','f5000000-0000-4000-8000-000000000002'),
  'block is in force');
select ok(public.unblock_user('f5000000-0000-4000-8000-000000000002'),'customer unblocks');
select ok(not app_private.is_blocked('f5000000-0000-4000-8000-000000000001','f5000000-0000-4000-8000-000000000002'),
  'block is lifted');
select is((select count(*)::integer from public.blocked_users),0,'unblocked rows leave the block list');
select ok(not public.unblock_user('f5000000-0000-4000-8000-000000000002'),'unblocking twice reports nothing to do');
select lives_ok($$select public.block_user('f5000000-0000-4000-8000-000000000002')$$,'customer can block again');
select is((select count(*)::integer from public.blocked_users),1,'re-block reuses the row');
select throws_ok($$select public.block_user('f5000000-0000-4000-8000-000000000001')$$,'22023',
  'choose another account to block','cannot block yourself');
select throws_ok($$update public.blocked_users set deleted_at=now()$$,'42501',null,
  'direct soft delete is no longer granted');

select lives_ok($$select public.remove_address('f5200000-0000-4000-8000-000000000002')$$,'customer removes an address');
select is((select count(*)::integer from public.addresses),1,'removed address leaves the list');
select pg_temp.act_as('f5000000-0000-4000-8000-000000000009');
select throws_ok($$select public.remove_address('f5200000-0000-4000-8000-000000000001')$$,'P0002',
  'address not found','another user cannot remove the address');

-- ---------- Removed catalogue rows stay hidden ----------
select is((select count(*)::integer from public.portfolio_items
  where professional_id='f5100000-0000-4000-8000-000000000001'),1,'signed-in user sees a live portfolio item');
select pg_temp.act_as('f5000000-0000-4000-8000-000000000002');
select lives_ok($$update public.portfolio_items set deleted_at=now()
  where id='f5800000-0000-4000-8000-000000000001'$$,'provider removes a portfolio item');
select is((select count(*)::integer from public.portfolio_items where deleted_at is not null),1,
  'owner still sees the removed item');
select pg_temp.act_as('f5000000-0000-4000-8000-000000000009');
select is((select count(*)::integer from public.portfolio_items
  where professional_id='f5100000-0000-4000-8000-000000000001'),0,'other signed-in users no longer see it');

-- ---------- Field verification ----------
select pg_temp.act_as('f5000000-0000-4000-8000-000000000001');
select throws_ok($$select public.submit_verification('field',null,'[]'::jsonb,'b5f-field-customer')$$,'42501',
  'field visits are for providers with a business location','a customer without a business cannot ask for a visit');
select pg_temp.act_as('f5000000-0000-4000-8000-000000000002');
select throws_ok($$select public.submit_verification('field',null,
  '[{"kind":"field_photo","storage_path":"x","mime_type":"image/jpeg","size_bytes":1}]'::jsonb,'b5f-field-photos')$$,
  '22023','field photos are added by the visiting City Manager','providers cannot upload their own visit photos');
insert into b5f_ids select 'field',public.submit_verification('field',null,'[]'::jsonb,'b5f-field-0001');
select is(public.submit_verification('field',null,'[]'::jsonb,'b5f-field-0001'),
  (select id from b5f_ids where name='field'),'field request is idempotent');
select pg_temp.act_as('f5000000-0000-4000-8000-000000000005');
select throws_ok($$select public.claim_verification_case((select id from b5f_ids where name='field'),
  'Taking a field case as an officer')$$,'42501',null,'verification officer cannot take a field case');
select pg_temp.act_as('f5000000-0000-4000-8000-000000000004');
select is((select count(*)::integer from public.verification_cases where level='field'
  and user_id='f5000000-0000-4000-8000-000000000002'),0,'another city''s manager cannot see the case');
select throws_ok($$select public.claim_verification_case((select id from b5f_ids where name='field'),
  'Taking a Calabar case from Uyo')$$,'42501',null,'another city''s manager cannot take the case');
select pg_temp.act_as('f5000000-0000-4000-8000-000000000003');
select is((select count(*)::integer from public.verification_cases where id=(select id from b5f_ids where name='field')),1,
  'Calabar manager sees the visit request');
select lives_ok($$select public.claim_verification_case((select id from b5f_ids where name='field'),
  'Booking the workshop visit for Thursday')$$,'Calabar manager takes the case');
select throws_ok($$select public.decide_verification((select id from b5f_ids where name='field'),'approved',
  'Approving before going to the workshop.')$$,'22023','record the field visit before approving',
  'approval needs a recorded visit');
select throws_ok($$select public.record_field_visit((select id from b5f_ids where name='field'),
  '[{"storage_path":"f5000000-0000-4000-8000-000000000002/f5600000-0000-4000-8000-000000000009.jpg","mime_type":"image/jpeg","size_bytes":1000}]'::jsonb,
  'Workshop seen at the listed address.')$$,'22023',null,'visit photos must be the manager''s own uploads');
select lives_ok($$select public.record_field_visit((select id from b5f_ids where name='field'),
  '[{"storage_path":"f5000000-0000-4000-8000-000000000003/f5600000-0000-4000-8000-000000000001.jpg","mime_type":"image/jpeg","size_bytes":1000}]'::jsonb,
  'Workshop seen at the listed address, signboard and tools match.')$$,'manager records the visit');
select is((select count(*)::integer from storage.objects where bucket_id='verification-docs'),1,
  'the visiting manager can read the visit photo');
select lives_ok($$select public.decide_verification((select id from b5f_ids where name='field'),'approved',
  'Workshop exists and matches the profile.')$$,'manager approves the field case');
reset role;
select is((select count(*)::integer from public.integrity_events where subject_user_id='f5000000-0000-4000-8000-000000000002'
  and event_type='field_verified'),1,'field approval is an integrity event');
select is((select count(*)::integer from public.audit_logs where table_name='verification_cases'
  and record_id=(select id from b5f_ids where name='field')),3,'claim, visit and decision are audited');

-- ---------- Fake review ring and first-job weight ----------
insert into public.reviews(author_id,subject_user_id,direction,transaction_kind,booking_id,professional_id,
  rating_overall,rating_quality,rating_communication,rating_punctuality,rating_value)
select ('f5000000-0000-4000-8000-00000000000'||(n+5))::uuid,'f5000000-0000-4000-8000-000000000002',
  'customer_to_provider','booking',('f5500000-0000-4000-8000-00000000000'||n)::uuid,
  'f5100000-0000-4000-8000-000000000001',5,5,5,5,5
from generate_series(1,3) n;
select is((select count(*)::integer from public.fraud_flags where subject_user_id='f5000000-0000-4000-8000-000000000002'
  and rule_code='review_ring_same_week' and status='open'),1,
  'three 5-star reviews from same-week accounts raise one fraud flag');
select is((select (components->>'review_quality')::numeric from public.integrity_scores
  where subject_user_id='f5000000-0000-4000-8000-000000000002'),16.59::numeric,
  'first three jobs count double in the review factor');
update public.app_config set value=jsonb_set(value,'{first_jobs_weight}','1') where key='integrity_score_v1';
select public.recompute_integrity_score('f5000000-0000-4000-8000-000000000002');
select is((select (components->>'review_quality')::numeric from public.integrity_scores
  where subject_user_id='f5000000-0000-4000-8000-000000000002'),15.31::numeric,
  'with weight 1 the factor is the plain Bayesian average');
select is((select rating_avg from public.professional_profiles where id='f5100000-0000-4000-8000-000000000001'),
  5.00::numeric,'public rating average is unweighted');

-- ---------- Storage worker queue ----------
select pgmq.send('storage_deletions',jsonb_build_object('bucket','verification-docs',
  'path','f5000000-0000-4000-8000-000000000003/f5600000-0000-4000-8000-000000000001.jpg',
  'reason','test','source_id',(select id from b5f_ids where name='field')));
set local role authenticated;
select pg_temp.act_as('f5000000-0000-4000-8000-000000000009');
select throws_ok($$select * from public.claim_storage_deletions(10)$$,'42501',null,'clients cannot claim deletions');
reset role;
create temp table b5f_claimed as select * from public.claim_storage_deletions(100)
  where path='f5000000-0000-4000-8000-000000000003/f5600000-0000-4000-8000-000000000001.jpg';
select is((select count(*)::integer from b5f_claimed),1,'worker claims the queued file');
select ok(public.ack_storage_deletion((select msg_id from b5f_claimed)),'worker acknowledges the delete');
select is((select count(*)::integer from pgmq.q_storage_deletions where msg_id=(select msg_id from b5f_claimed)),0,
  'acknowledged message leaves the queue');
select is((select count(*)::integer from cron.job where jobname='proximart-storage-worker'),1,'worker is scheduled');

select * from finish();
rollback;
