-- A signed-in user deletes their own account from Settings.
-- Profile, posts, chats, messages and reports go with it (ON DELETE CASCADE).
-- Returns the photo paths of the deleted posts so the app can clear them from storage.
-- Admins are refused here so the app can never be left without one by accident.
create or replace function public.delete_my_account()
returns text[]
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  paths text[];
begin
  if me is null then
    raise exception 'Hyr përsëri për ta fshirë llogarinë' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles where id = me and role = 'admin') then
    raise exception 'Adminët nuk mund ta fshijnë llogarinë nga këtu.';
  end if;

  select coalesce(array_agg(p), '{}') into paths
    from public.items i, unnest(i.photos) as p
   where i.owner_id = me;

  delete from auth.users where id = me;
  return paths;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
