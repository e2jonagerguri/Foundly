-- Fix: photo uploads failed with "The database schema is invalid or incompatible"
-- (run after 20261215120000_security.sql).
-- The 60-photos-per-person limit counted storage.objects from inside a rule on storage.objects,
-- which Postgres refuses as infinite recursion. The count now runs in a helper that reads the
-- table directly, and the rule only asks the helper.

create or replace function private.my_photo_count()
returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::int from storage.objects
   where bucket_id = 'item-photos'
     and (storage.foldername(name))[1] = (select auth.uid())::text
$$;
revoke all on function private.my_photo_count() from public, anon;
grant execute on function private.my_photo_count() to authenticated;

drop policy if exists "item photos: upload into own folder" on storage.objects;
create policy "item photos: upload into own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not (select private.is_blocked())
    and (select private.my_photo_count()) < 60
  );
