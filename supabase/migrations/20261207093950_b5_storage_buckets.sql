-- B5: Storage buckets and object policies.
--
-- Every path starts with the uploader's user id: {user_id}/{uuid}.{ext}. Chat files use
-- {conversation_id}/{user_id}/{uuid}.{ext}. Public buckets serve files by public URL;
-- private buckets are read only through these policies or short-lived signed URLs that
-- an Edge Function issues after the same checks. No authenticated user can update or
-- delete a private file: retention jobs remove them through the Storage API.

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values
  ('listing-images', 'listing-images', true, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('portfolio', 'portfolio', true, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('store-images', 'store-images', true, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('place-photos', 'place-photos', true, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('verification-docs', 'verification-docs', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('dispute-evidence', 'dispute-evidence', false, 31457280,
    array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime',
      'application/pdf']),
  ('chat-attachments', 'chat-attachments', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/ogg', 'audio/mp4',
      'audio/aac', 'application/pdf']),
  ('handover-evidence', 'handover-evidence', false, 31457280,
    array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets: the owner manages files under their own prefix. Reads are by public URL.
create policy public_media_owner_read on storage.objects for select to authenticated
using (bucket_id in ('listing-images', 'portfolio', 'store-images', 'place-photos', 'avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy public_media_owner_insert on storage.objects for insert to authenticated
with check (bucket_id in ('listing-images', 'portfolio', 'store-images', 'place-photos', 'avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy public_media_owner_update on storage.objects for update to authenticated
using (bucket_id in ('listing-images', 'portfolio', 'store-images', 'place-photos', 'avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id in ('listing-images', 'portfolio', 'store-images', 'place-photos', 'avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy public_media_owner_delete on storage.objects for delete to authenticated
using (bucket_id in ('listing-images', 'portfolio', 'store-images', 'place-photos', 'avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Private uploads: own prefix only. Linking the file to a case or message happens in the
-- owning function, which checks that the object exists and belongs to the caller.
create policy private_evidence_owner_insert on storage.objects for insert to authenticated
with check (bucket_id in ('verification-docs', 'dispute-evidence', 'handover-evidence')
  and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy chat_attachments_member_insert on storage.objects for insert to authenticated
with check (bucket_id = 'chat-attachments'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and app_private.can_use_conversation_topic('conversation:' || (storage.foldername(name))[1]));

-- Verification documents: never readable by their uploader after submission, only by the
-- assigned Verification Officer (or visiting City Manager) while the case is open, or
-- Admin and Super Admin.
create policy verification_docs_staff_read on storage.objects for select to authenticated
using (bucket_id = 'verification-docs' and exists (
  select 1 from public.verification_documents d join public.verification_cases c on c.id = d.case_id
  where d.storage_path = storage.objects.name and (
    (app_private.can_work_verification(c.level, c.city_id) and c.assigned_to = (select auth.uid())
      and c.status in ('submitted', 'in_review'))
    or app_private.has_staff_role('admin') or app_private.has_staff_role('super_admin'))));

-- Dispute evidence: the uploader, both parties of the case it is attached to, and staff
-- who can access that case.
create policy dispute_evidence_party_read on storage.objects for select to authenticated
using (bucket_id = 'dispute-evidence' and (
  (storage.foldername(name))[1] = (select auth.uid())::text
  or exists (select 1 from public.dispute_evidence e where e.storage_path = storage.objects.name
    and (app_private.is_dispute_party(e.dispute_id) or app_private.can_access_case(e.dispute_id)))));

-- Chat attachments: current members while the message is not deleted for everyone, and
-- staff with a live access grant.
create policy chat_attachments_member_read on storage.objects for select to authenticated
using (bucket_id = 'chat-attachments' and exists (
  select 1 from public.message_attachments a join public.messages m on m.id = a.message_id
  where a.storage_path = storage.objects.name and (
    (app_private.is_conversation_member(a.conversation_id) and m.deleted_for_everyone_at is null)
    or app_private.has_conversation_grant(a.conversation_id))));

-- Handover evidence: rental and space handover tables are not built yet, so only the
-- uploader can read their own files until those tables add a party-based policy.
create policy handover_evidence_owner_read on storage.objects for select to authenticated
using (bucket_id = 'handover-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
