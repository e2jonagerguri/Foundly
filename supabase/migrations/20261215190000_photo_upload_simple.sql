-- 20 Photo upload simple
-- Photos failed to upload again on the live project ("The database schema is invalid or incompatible").
-- The cause is the 60-photos-per-person count inside the upload rule: on hosted Supabase, the storage
-- tables don't allow that check, even through a helper function. So the upload rule goes back to the
-- simple rule that always worked: only into your own folder, and not while blocked.
-- Spam stays limited by the other rules: at most 3 photos per post, the daily limit on new posts,
-- and the 5 MB limit per photo on the bucket.

drop policy if exists "item photos: upload into own folder" on storage.objects;
create policy "item photos: upload into own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not (select private.is_blocked())
  );

-- the helper is no longer used
drop function if exists private.my_photo_count();
