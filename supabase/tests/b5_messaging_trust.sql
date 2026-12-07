begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- Actors: C customer, P provider, X unrelated user, S support, R1/R2 resolution,
-- A admin, V verification, M moderator.
insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at)
select ('e5000000-0000-4000-8000-00000000000'||n)::uuid,'00000000-0000-0000-0000-000000000000',
  'authenticated','authenticated','b5-actor-'||n||'@example.invalid','',now()
from generate_series(1,9) n;
insert into public.staff_roles(user_id,role) values
('e5000000-0000-4000-8000-000000000004','support'),
('e5000000-0000-4000-8000-000000000005','resolution'),
('e5000000-0000-4000-8000-000000000006','resolution'),
('e5000000-0000-4000-8000-000000000007','admin'),
('e5000000-0000-4000-8000-000000000008','verification'),
('e5000000-0000-4000-8000-000000000009','moderator');
insert into public.addresses(id,owner_id,area_id,label,line) values
('e5200000-0000-4000-8000-000000000001','e5000000-0000-4000-8000-000000000001',
 (select id from public.areas where slug='marian'),'Home','12 Trust Street');
insert into public.professional_profiles(id,owner_id,display_name,slug,city_id,base_area_id,status)
values('e5100000-0000-4000-8000-000000000001','e5000000-0000-4000-8000-000000000002',
 'Trust Professional','b5-trust-pro',(select id from public.cities where slug='calabar'),
 (select id from public.areas where slug='marian'),'active');
insert into public.service_requests(id,customer_id,category_id,description,area_id,status,idempotency_key,input_hash)
select ('e5300000-0000-4000-8000-00000000000'||n)::uuid,'e5000000-0000-4000-8000-000000000001',
  (select id from public.service_categories where slug='electrician'),
  'Repair the wiring and inspect the kitchen circuit board.',
  (select id from public.areas where slug='marian'),
  case n when 1 then 'completed'::public.request_status else 'in_progress'::public.request_status end,
  'b5-request-'||n,'fixture'
from generate_series(1,3) n;
insert into public.quotations(id,request_id,professional_id,proposed_window,status,total_kobo,idempotency_key,input_hash)
select ('e5400000-0000-4000-8000-00000000000'||n)::uuid,('e5300000-0000-4000-8000-00000000000'||n)::uuid,
  'e5100000-0000-4000-8000-000000000001',tstzrange(now()-interval '3 days',now()-interval '2 days','[)'),
  'accepted',20000,'b5-quote-'||n,'fixture'
from generate_series(1,3) n;
-- B1 confirmed complete yesterday (reviewable); B2 work completed (disputable, not reviewable);
-- B3 only confirmed by the provider (neither).
insert into public.bookings(id,customer_id,professional_id,request_id,quotation_id,quote_snapshot,
  scheduled_window,address_id,payment_mode,amount_kobo,deposit_kobo,accept_idempotency_key,status,
  work_completed_at,closed_at)
select ('e5500000-0000-4000-8000-00000000000'||n)::uuid,'e5000000-0000-4000-8000-000000000001',
  'e5100000-0000-4000-8000-000000000001',('e5300000-0000-4000-8000-00000000000'||n)::uuid,
  ('e5400000-0000-4000-8000-00000000000'||n)::uuid,'{}'::jsonb,
  tstzrange(now()-interval '3 days',now()-interval '2 days','[)'),
  'e5200000-0000-4000-8000-000000000001','pay_on_completion',20000,0,'b5-accept-'||n,
  case n when 1 then 'customer_confirmed'::public.booking_status when 2 then 'work_completed'::public.booking_status
    else 'confirmed'::public.booking_status end,
  case when n<3 then now()-interval '1 day' end,
  case when n=1 then now()-interval '1 day' end
from generate_series(1,3) n;
-- Uploaded objects, as the Storage API would record them.
insert into storage.objects(bucket_id,name,owner_id,metadata) values
('dispute-evidence','e5000000-0000-4000-8000-000000000001/e5600000-0000-4000-8000-000000000001.jpg',
 'e5000000-0000-4000-8000-000000000001','{"size":1000,"mimetype":"image/jpeg"}'),
('verification-docs','e5000000-0000-4000-8000-000000000002/e5600000-0000-4000-8000-000000000002.jpg',
 'e5000000-0000-4000-8000-000000000002','{"size":1000,"mimetype":"image/jpeg"}'),
('verification-docs','e5000000-0000-4000-8000-000000000002/e5600000-0000-4000-8000-000000000003.pdf',
 'e5000000-0000-4000-8000-000000000002','{"size":1000,"mimetype":"application/pdf"}');

create function pg_temp.act_as(p_user text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',p_user,true),
    set_config('request.jwt.claim.role','authenticated',true);
$$;
create temp table b5_ids(name text primary key, id uuid);
grant select,insert on b5_ids to anon,authenticated;

-- ---------- Messaging ----------
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000001');
insert into b5_ids select 'conv',public.get_or_create_conversation('booking','e5500000-0000-4000-8000-000000000001',
  'e5000000-0000-4000-8000-000000000002');
select is(public.get_or_create_conversation('booking','e5500000-0000-4000-8000-000000000001',
  'e5000000-0000-4000-8000-000000000002'),(select id from b5_ids where name='conv'),
  'same context and same two people reuse the thread');
insert into b5_ids select 'msg1',(public.send_message((select id from b5_ids where name='conv'),'text',
  'Good morning, are you on the way?','{}'::jsonb,'e5700000-0000-4000-8000-000000000001')).id;
select is((public.send_message((select id from b5_ids where name='conv'),'text',
  'Good morning, are you on the way?','{}'::jsonb,'e5700000-0000-4000-8000-000000000001')).id,
  (select id from b5_ids where name='msg1'),'repeated client_id returns the stored message');
select is((select count(*)::integer from public.messages where conversation_id=(select id from b5_ids where name='conv')),
  1,'offline retry did not duplicate the message');
select throws_ok($$select public.send_message((select id from b5_ids where name='conv'),'system',
  'I am staff','{}'::jsonb,'e5700000-0000-4000-8000-000000000009')$$,'42501',
  'system messages are written by Proximart','clients cannot write system messages');
select throws_ok($$select public.send_message((select id from b5_ids where name='conv'),'location',
  null,'{"lat":4.95,"lng":8.33}'::jsonb,'e5700000-0000-4000-8000-000000000008')$$,'42501',
  'exact location is only shared inside an active booking','exact pin refused outside an active booking');
reset role;

set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000003');
select is((select count(*)::integer from public.conversations),0,'non-member cannot see the conversation');
select is((select count(*)::integer from public.messages),0,'non-member cannot read messages');
select ok(not app_private.can_use_conversation_topic('conversation:'||(select id from b5_ids where name='conv')),
  'non-member cannot join the conversation channel');
select throws_ok($$select public.send_message((select id from b5_ids where name='conv'),'text','hello',
  '{}'::jsonb,'e5700000-0000-4000-8000-000000000002')$$,'42501','conversation member required',
  'non-member cannot post');
select throws_ok($$select public.get_or_create_conversation('booking','e5500000-0000-4000-8000-000000000001',
  'e5000000-0000-4000-8000-000000000002')$$,'42501','both people must be parties to this context',
  'outsider cannot open a thread on someone else''s booking');
reset role;
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000002');
select ok(app_private.can_use_conversation_topic('conversation:'||(select id from b5_ids where name='conv')),
  'member can join the conversation channel');
select is((select count(*)::integer from public.messages),1,'member reads the thread');
reset role;
select is((select count(*)::integer from pg_policies where schemaname='realtime' and tablename='messages'
  and policyname in ('conversation_members_receive','conversation_members_presence')),2,
  'realtime.messages is guarded by member-only policies');

-- Blocking stops messages in both directions.
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000002');
insert into public.blocked_users(blocker_id,blocked_id)
values('e5000000-0000-4000-8000-000000000002','e5000000-0000-4000-8000-000000000001');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000001');
select throws_ok($$select public.send_message((select id from b5_ids where name='conv'),'text','still there?',
  '{}'::jsonb,'e5700000-0000-4000-8000-000000000003')$$,'42501','messaging is blocked between these accounts',
  'blocked user cannot message');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000002');
select ok(public.unblock_user('e5000000-0000-4000-8000-000000000001'),'provider unblocks the customer');
reset role;

-- Delete for everyone: within 10 minutes only, and the content is kept for staff.
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000001');
insert into b5_ids select 'msg2',(public.send_message((select id from b5_ids where name='conv'),'text',
  'Wrong chat, sorry','{}'::jsonb,'e5700000-0000-4000-8000-000000000004')).id;
select lives_ok($$select public.delete_message_for_everyone((select id from b5_ids where name='msg2'))$$,
  'sender deletes for everyone within 10 minutes');
select is((select body from public.messages where id=(select id from b5_ids where name='msg2')),null::text,
  'deleted message shows no body');
reset role;
select is((select body from public.message_deleted_content where message_id=(select id from b5_ids where name='msg2')),
  'Wrong chat, sorry','deleted content is preserved for evidence');
update public.messages set created_at=now()-interval '11 minutes' where id=(select id from b5_ids where name='msg1');
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000001');
select throws_ok($$select public.delete_message_for_everyone((select id from b5_ids where name='msg1'))$$,
  '22023','delete for everyone is only possible within 10 minutes','no delete for everyone after 10 minutes');
reset role;

-- ---------- Staff chat access ----------
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000004');
select is((select count(*)::integer from public.messages),0,'support staff cannot read chats without a grant');
select throws_ok($$select public.grant_conversation_access((select id from b5_ids where name='conv'),
  'support_case','e5000000-0000-4000-8000-000000000099','Reading without a ticket')$$,'42501',
  'no linked case authorises this access','grant needs a real linked case');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000001');
insert into b5_ids select 'ticket',public.create_support_case('Provider stopped replying',
  'booking','My provider has not replied since yesterday.','b5-ticket-001');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000004');
insert into b5_ids select 'grant',public.grant_conversation_access((select id from b5_ids where name='conv'),
  'support_case',(select id from b5_ids where name='ticket'),'Checking the chat for ticket about silence');
select is((select count(*)::integer from public.messages where kind<>'system'),2,
  'support reads the chat with a live grant');
reset role;
select is((select count(*)::integer from public.audit_logs where action='conversation.staff_access'
  and record_id=(select id from b5_ids where name='conv')),1,'staff access is audited');
select is((select count(*)::integer from public.messages where conversation_id=(select id from b5_ids where name='conv')
  and kind='system' and metadata->>'event'='staff_access'),1,'members are told staff opened the chat');
update public.staff_access_grants set created_at=now()-interval '25 hours',expires_at=now()-interval '1 hour'
where id=(select id from b5_ids where name='grant');
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000004');
select is((select count(*)::integer from public.messages),0,'access ends when the grant expires');
reset role;

-- ---------- Reviews ----------
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000001');
select throws_ok($$select public.submit_review('booking','e5500000-0000-4000-8000-000000000003',
  '{"overall":5,"quality":5,"communication":5,"punctuality":5,"value":5}'::jsonb)$$,'22023',
  'reviews open once the booking is confirmed complete','review without a completed transaction fails');
insert into b5_ids select 'review',public.submit_review('booking','e5500000-0000-4000-8000-000000000001',
  '{"overall":5,"quality":5,"communication":4,"punctuality":5,"value":4}'::jsonb,'Neat, careful work.','{}',true);
select throws_ok($$select public.submit_review('booking','e5500000-0000-4000-8000-000000000001',
  '{"overall":1,"quality":1,"communication":1,"punctuality":1,"value":1}'::jsonb)$$,'23505',
  'you have already reviewed this booking','a second review fails');
reset role;
select is((select status from public.bookings where id='e5500000-0000-4000-8000-000000000001'),
  'reviewed'::public.booking_status,'review moves the booking to reviewed');
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000002');
select throws_ok($$select public.edit_review((select id from b5_ids where name='review'),
  '{"overall":5,"quality":5,"communication":5,"punctuality":5,"value":5}'::jsonb,'Edited by provider')$$,
  '42501','only the author can edit a review','provider cannot edit a review through the function');
select throws_ok($$update public.reviews set rating_overall=5,body='Edited' where id=(select id from b5_ids where name='review')$$,
  '42501',null,'provider cannot update a review directly');
select throws_ok($$delete from public.reviews where id=(select id from b5_ids where name='review')$$,
  '42501',null,'provider cannot delete a review');
select lives_ok($$select public.respond_to_review((select id from b5_ids where name='review'),
  'Thank you for having me.')$$,'provider responds once');
select throws_ok($$select public.respond_to_review((select id from b5_ids where name='review'),'Again')$$,
  '23505','you have already responded to this review','second response fails');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000001');
select lives_ok($$select public.edit_review((select id from b5_ids where name='review'),
  '{"overall":4,"quality":4,"communication":4,"punctuality":5,"value":4}'::jsonb,'Neat work.')$$,
  'author edits once within 48 hours');
select throws_ok($$select public.edit_review((select id from b5_ids where name='review'),
  '{"overall":3,"quality":3,"communication":3,"punctuality":3,"value":3}'::jsonb,'Again')$$,
  '22023','a review can be edited once within 48 hours','second edit fails');
reset role;
set local role anon;
select is((select count(*)::integer from public.reviews where id=(select id from b5_ids where name='review')),1,
  'published review is public');
reset role;

-- ---------- Integrity Score ----------
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000002');
select throws_ok($$insert into public.integrity_scores(subject_user_id,score,is_new_provider,score_version)
  values('e5000000-0000-4000-8000-000000000002',100,false,1)$$,'42501',null,'clients cannot insert scores');
select throws_ok($$update public.integrity_scores set score=100$$,'42501',null,'clients cannot update scores');
select throws_ok($$delete from public.integrity_scores$$,'42501',null,'clients cannot delete scores');
select throws_ok($$insert into public.integrity_events(subject_user_id,event_type,points,reason,related_entity_type,related_entity_id)
  values('e5000000-0000-4000-8000-000000000002','score_adjustment',20,'Self awarded points','manual',gen_random_uuid())$$,
  '42501',null,'clients cannot write integrity events');
select throws_ok($$update public.professional_profiles set rating_avg=5,rating_count=99
  where id='e5100000-0000-4000-8000-000000000001'$$,'42501',null,'clients cannot write rating stats');
select is((select is_new_provider from public.integrity_scores where subject_user_id='e5000000-0000-4000-8000-000000000002'),
  true,'provider with fewer than 3 completed jobs is a New Provider');
select is((select score from public.integrity_scores where subject_user_id='e5000000-0000-4000-8000-000000000002'),
  null::smallint,'New Provider has no score');
reset role;
select is((select rating_count from public.professional_profiles where id='e5100000-0000-4000-8000-000000000001'),
  1,'rating stats are written by the scorer');
select is((select score from public.public_integrity_scores where subject_user_id='e5000000-0000-4000-8000-000000000002'),
  null::smallint,'public view shows New Provider');

-- ---------- Disputes ----------
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000001');
insert into b5_ids select 'conv2',public.get_or_create_conversation('booking','e5500000-0000-4000-8000-000000000002',
  'e5000000-0000-4000-8000-000000000002');
insert into b5_ids select 'msg3',(public.send_message((select id from b5_ids where name='conv2'),'text',
  'Two sockets are still dead after your visit.','{}'::jsonb,'e5700000-0000-4000-8000-000000000005')).id;
select throws_ok($$select public.open_dispute('booking','e5500000-0000-4000-8000-000000000003','incomplete_work',
  'partial_refund','The provider confirmed and then never showed up at all.','b5-dispute-early')$$,'22023',
  'invalid booking transition','a confirmed booking cannot be disputed yet');
insert into b5_ids select 'dispute',public.open_dispute('booking','e5500000-0000-4000-8000-000000000002',
  'incomplete_work','correction','Half of the sockets still do not work after the visit.','b5-dispute-001',
  '[{"kind":"photo","storage_path":"e5000000-0000-4000-8000-000000000001/e5600000-0000-4000-8000-000000000001.jpg","mime_type":"image/jpeg","size_bytes":1000}]'::jsonb);
select is(public.open_dispute('booking','e5500000-0000-4000-8000-000000000002',
  'incomplete_work','correction','Half of the sockets still do not work after the visit.','b5-dispute-001'),
  (select id from b5_ids where name='dispute'),'repeated idempotency key returns the same case');
reset role;
select is((select status from public.bookings where id='e5500000-0000-4000-8000-000000000002'),
  'disputed'::public.booking_status,'opening a case disputes the booking');
select ok((select settlement_hold from public.bookings where id='e5500000-0000-4000-8000-000000000002'),
  'opening a case pauses settlement');
select throws_ok($$delete from public.dispute_evidence$$,'55000',null,'dispute evidence cannot be deleted');
select throws_ok($$update public.dispute_evidence set note='changed'$$,'55000',null,'dispute evidence cannot be edited');
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000001');
select throws_ok($$delete from public.dispute_evidence$$,'42501',null,'party cannot delete evidence');
select throws_ok($$select public.delete_message_for_everyone((select id from b5_ids where name='msg3'))$$,'42501',
  'messages linked to an open case are kept as evidence','messages linked to an open case cannot be deleted for everyone');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000002');
select lives_ok($$select public.respond_dispute((select id from b5_ids where name='dispute'),
  'Two sockets need a new part that the customer agreed to buy.')$$,'respondent replies');
reset role;
select is((select status from public.disputes where id=(select id from b5_ids where name='dispute')),
  'under_review'::public.dispute_status,'reply moves the case to review');

set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000007');
select lives_ok($$select public.assign_dispute((select id from b5_ids where name='dispute'),
  'e5000000-0000-4000-8000-000000000005','Assign to first officer')$$,'admin assigns the case');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000006');
select throws_ok($$select public.decide_dispute((select id from b5_ids where name='dispute'),'warning',0,
  (-3)::smallint,'An unassigned officer should not be able to decide this case.')$$,'42501',
  'assigned resolution officer required','unassigned officer cannot decide');
select is((select count(*)::integer from public.disputes),0,'unassigned officer cannot read the case');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000005');
select throws_ok($$select public.decide_dispute((select id from b5_ids where name='dispute'),'partial_refund',5000,
  0::smallint,'Refund requested but the booking has no verified payment.')$$,'22023',
  'no verified payment to refund','no refund without a verified payment');
select lives_ok($$select public.decide_dispute((select id from b5_ids where name='dispute'),'warning',0,
  (-3)::smallint,'Work was left incomplete without telling the customer in advance.')$$,
  'assigned officer decides with written reasons');
reset role;
select is((select status from public.bookings where id='e5500000-0000-4000-8000-000000000002'),
  'resolved'::public.booking_status,'decision resolves the booking');
select is((select points from public.integrity_events where subject_user_id='e5000000-0000-4000-8000-000000000002'
  and event_type='confirmed_complaint'),(-3)::smallint,'decision applies a score event, not a score edit');
select ok((select settlement_hold from public.bookings where id='e5500000-0000-4000-8000-000000000002'),
  'settlement stays paused during the appeal window');

set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000002');
select lives_ok($$select public.appeal_dispute((select id from b5_ids where name='dispute'),
  'The missing part was the customer''s to buy, as our chat shows.')$$,'respondent appeals once');
select throws_ok($$select public.appeal_dispute((select id from b5_ids where name='dispute'),
  'Appealing a second time to see if anything changes.')$$,'23505',
  'this case has already been appealed','second appeal fails');
reset role;
insert into b5_ids select 'appeal',id from public.appeals where dispute_id=(select id from b5_ids where name='dispute');
select isnt((select reviewer_id from public.appeals where dispute_id=(select id from b5_ids where name='dispute')),
  'e5000000-0000-4000-8000-000000000005'::uuid,'appeal goes to a different officer');
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000005');
select throws_ok($$select public.decide_appeal((select id from b5_ids where name='appeal'),'overturned',
  'The original officer must not review their own decision.')$$,'42501',null,
  'original officer cannot decide the appeal');
-- Pin the appeal to the second test officer, in case the hosted project has other officers.
select pg_temp.act_as('e5000000-0000-4000-8000-000000000007');
select throws_ok($$select public.assign_dispute((select id from b5_ids where name='dispute'),
  'e5000000-0000-4000-8000-000000000005','Send the appeal back to the original officer')$$,'42501',
  'appeal needs a different officer','appeal cannot be reassigned to the original officer');
select lives_ok($$select public.assign_dispute((select id from b5_ids where name='dispute'),
  'e5000000-0000-4000-8000-000000000006','Pin appeal to the second test officer')$$,'admin assigns the appeal');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000006');
select lives_ok($$select public.decide_appeal((select id from b5_ids where name='appeal'),'overturned',
  'The chat shows the customer agreed to supply the missing part.')$$,'different officer decides the appeal');
reset role;
select is((select points from public.integrity_events where subject_user_id='e5000000-0000-4000-8000-000000000002'
  and event_type='appeal_successful'),3::smallint,'won appeal restores the points');
select is((select status from public.disputes where id=(select id from b5_ids where name='dispute')),
  'closed'::public.dispute_status,'appeal decision closes the case');
select ok(not (select settlement_hold from public.bookings where id='e5500000-0000-4000-8000-000000000002'),
  'closing the case lifts the settlement hold');

-- ---------- Verification and private storage ----------
set local role authenticated;
select pg_temp.act_as('e5000000-0000-4000-8000-000000000002');
insert into b5_ids select 'vcase',public.submit_verification('identity',null,
  '[{"kind":"selfie","storage_path":"e5000000-0000-4000-8000-000000000002/e5600000-0000-4000-8000-000000000002.jpg","mime_type":"image/jpeg","size_bytes":1000},
    {"kind":"national_id","storage_path":"e5000000-0000-4000-8000-000000000002/e5600000-0000-4000-8000-000000000003.pdf","mime_type":"application/pdf","size_bytes":1000}]'::jsonb,
  'b5-verify-001');
select is((select count(*)::integer from storage.objects where bucket_id='verification-docs'),0,
  'uploader cannot read identity documents back');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000003');
select is((select count(*)::integer from storage.objects where bucket_id='verification-docs'),0,
  'unrelated user cannot read verification documents');
select is((select count(*)::integer from storage.objects where bucket_id='dispute-evidence'),0,
  'unrelated user cannot read dispute evidence');
select throws_ok($$select public.decide_verification((select id from b5_ids where name='vcase'),'approved',
  'Approving my own friend without a role.')$$,'42501','verification officer or City Manager for this city required',
  'non-staff cannot decide verification');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000002');
select is((select count(*)::integer from storage.objects where bucket_id='dispute-evidence'),1,
  'the other party can read case evidence');
select pg_temp.act_as('e5000000-0000-4000-8000-000000000008');
select is((select count(*)::integer from storage.objects where bucket_id='verification-docs'),0,
  'officer cannot read documents before taking the case');
select lives_ok($$select public.claim_verification_case((select id from b5_ids where name='vcase'),
  'Taking the next identity case')$$,'officer takes the case');
select is((select count(*)::integer from storage.objects where bucket_id='verification-docs'),2,
  'assigned officer can read the documents');
select lives_ok($$select public.decide_verification((select id from b5_ids where name='vcase'),'approved',
  'Selfie matches the national ID photo.')$$,'officer approves');
select is((select count(*)::integer from storage.objects where bucket_id='verification-docs'),0,
  'document access ends with the decision');
reset role;
select is((select count(*)::integer from public.integrity_events where subject_user_id='e5000000-0000-4000-8000-000000000002'
  and event_type='identity_verified'),1,'approval is recorded as an integrity event');
select is((select count(*)::integer from public.audit_logs where table_name='verification_cases'
  and record_id=(select id from b5_ids where name='vcase')),2,'claim and decision are audited');
select is((select count(*)::integer from pg_policies where schemaname='storage' and tablename='objects'
  and cmd='DELETE' and (qual like '%dispute-evidence%' or qual like '%verification-docs%'
    or qual like '%chat-attachments%' or qual like '%handover-evidence%')),0,
  'no client delete policy exists on private buckets');

-- ---------- RLS coverage ----------
select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r' and not c.relrowsecurity),0,'every public table has RLS');
select ok(not has_table_privilege('authenticated','public.messages','INSERT'),'clients cannot insert messages directly');
select ok(not has_table_privilege('authenticated','public.disputes','UPDATE'),'clients cannot update disputes');
select ok(not has_table_privilege('authenticated','public.refund_requests','INSERT'),'clients cannot create refund requests');
select ok(not has_table_privilege('authenticated','public.calls','INSERT'),'clients cannot write call records');
select ok(not has_table_privilege('authenticated','public.staff_access_grants','INSERT'),'staff cannot self-grant without the function');

select * from finish();
rollback;
