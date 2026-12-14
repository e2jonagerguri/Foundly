-- Foundly: photos on posts.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
--
-- Files live in the Storage bucket "item-photos" at <user id>/<random name>.jpg.
-- items.photos (already in the table) keeps up to 3 of those paths.

-- ---------- Bucket ----------
-- Public read so a photo URL works in <img>, but only image files up to 5 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-photos', 'item-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------- Who may do what with the files ----------
-- Upload only into your own folder, and not when the account is blocked.
drop policy if exists "item photos: upload into own folder" on storage.objects;
create policy "item photos: upload into own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_blocked)
  );

-- Listing and deleting: your own folder; admins everything. (Showing a photo uses its public URL, not this.)
drop policy if exists "item photos: owner or admin can list" on storage.objects;
create policy "item photos: owner or admin can list" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'item-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin()))
  );

drop policy if exists "item photos: owner or admin can delete" on storage.objects;
create policy "item photos: owner or admin can delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'item-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin()))
  );

-- ---------- The post may point only at its owner's files, at most 3 ----------
alter table public.items drop constraint if exists items_photos_max;
alter table public.items add constraint items_photos_max check (cardinality(photos) <= 3);

create or replace function private.guard_item_photos()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  p text;
begin
  foreach p in array coalesce(new.photos, '{}') loop
    if p !~ ('^' || new.owner_id::text || '/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$') then
      raise exception 'Photo path % does not belong to this post''s owner', p;
    end if;
  end loop;
  return new;
end $$;

drop trigger if exists items_photos_guard on public.items;
create trigger items_photos_guard
  before insert or update of photos on public.items
  for each row execute function private.guard_item_photos();
