-- Admin user management: list (with email and last sign-in), edit, delete.
-- Every function checks private.is_admin() itself; the app's checks are only for comfort.
-- Creating accounts needs the auth admin API, so that lives in the edge function admin-create-user.

-- ---------- List ----------
create or replace function public.admin_users()
returns table (
  id uuid,
  full_name text,
  city text,
  role text,
  is_blocked boolean,
  created_at timestamptz,
  email text,
  last_sign_in_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Vetëm adminët' using errcode = '42501';
  end if;
  return query
    select p.id, p.full_name, p.city, p.role::text, p.is_blocked, p.created_at, u.email::text, u.last_sign_in_at
    from public.profiles p
    left join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

-- ---------- Edit name, city and role ----------
create or replace function public.admin_update_user(target uuid, new_name text, new_city text, new_role text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  clean_name text := btrim(coalesce(new_name, ''));
begin
  if not private.is_admin() then
    raise exception 'Vetëm adminët' using errcode = '42501';
  end if;
  if new_role not in ('user', 'admin') then
    raise exception 'Roli duhet të jetë user ose admin';
  end if;
  if target = (select auth.uid()) and new_role <> 'admin' then
    raise exception 'Nuk mund ta heqësh veten nga adminët';
  end if;
  if char_length(clean_name) < 2 or char_length(clean_name) > 80 then
    raise exception 'Emri duhet të ketë 2 deri në 80 shkronja';
  end if;

  update public.profiles
     set full_name = clean_name,
         city = nullif(btrim(coalesce(new_city, '')), ''),
         role = new_role::public.user_role,
         -- an admin cannot stay blocked
         is_blocked = case when new_role = 'admin' then false else is_blocked end
   where id = target;
  if not found then
    raise exception 'Përdoruesi nuk u gjet';
  end if;
end;
$$;

-- ---------- Delete ----------
-- Removes the account itself (auth.users). Profile, posts, chats, messages and reports
-- go with it through the existing ON DELETE CASCADE keys.
-- Returns the photo paths of the deleted posts so the app can clear them from storage.
create or replace function public.admin_delete_user(target uuid)
returns text[]
language plpgsql security definer
set search_path = ''
as $$
declare
  paths text[];
begin
  if not private.is_admin() then
    raise exception 'Vetëm adminët' using errcode = '42501';
  end if;
  if target = (select auth.uid()) then
    raise exception 'Nuk mund ta fshish llogarinë tënde';
  end if;
  if exists (select 1 from public.profiles where id = target and role = 'admin') then
    raise exception 'Hiqe më parë rolin e adminit, pastaj fshije';
  end if;

  select coalesce(array_agg(p), '{}') into paths
    from public.items i, unnest(i.photos) as p
   where i.owner_id = target;

  delete from auth.users where id = target;
  if not found then
    raise exception 'Përdoruesi nuk u gjet';
  end if;
  return paths;
end;
$$;

revoke all on function public.admin_users() from public, anon;
revoke all on function public.admin_update_user(uuid, text, text, text) from public, anon;
revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_users() to authenticated;
grant execute on function public.admin_update_user(uuid, text, text, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
