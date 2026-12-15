-- Owners edit, close, reopen and delete their own posts (run after 20261215090000_claim_inbox.sql).
--  * Editing an approved or rejected post sends it back to review ('pending'), so nothing new goes
--    public without an admin seeing it. The kind (lost/found) can't change.
--  * Closing ('closed') hides a post that isn't needed any more without deleting it; 'returned' marks it solved.
--    Owners can close or mark returned an active post, and reopen a closed or returned one.
--  * Deleting was already allowed ("owners or admins delete items"); chats, answers and reports go with it.

alter type public.item_status add value if not exists 'closed';

create or replace function private.guard_item_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Owner cannot be changed';
  end if;
  -- admins and server-side code keep full control
  if (select auth.uid()) is null or private.is_admin() then
    return new;
  end if;

  -- the owner changed what the post says or shows
  if (new.kind, new.title, new.category, new.description, new.city, new.location_text, new.lat, new.lng,
      new.happened_at, new.photos, new.current_holder, new.verification_question, new.hide_personal_details)
     is distinct from
     (old.kind, old.title, old.category, old.description, old.city, old.location_text, old.lat, old.lng,
      old.happened_at, old.photos, old.current_holder, old.verification_question, old.hide_personal_details) then
    if new.kind is distinct from old.kind then
      raise exception 'Lloji i postimit nuk ndryshohet';
    end if;
    if old.status::text in ('returned', 'closed') then
      raise exception 'Rihape postimin para se ta ndryshosh';
    end if;
    new.status := 'pending'; -- back to review
    return new;
  end if;

  -- only these status changes are the owner's to make
  if new.status is distinct from old.status
     and not (
       (old.status::text = 'approved' and new.status::text in ('returned', 'closed'))
       or (old.status::text in ('returned', 'closed') and new.status::text = 'approved')
     ) then
    raise exception 'Vetëm adminët miratojnë ose refuzojnë postimet';
  end if;
  return new;
end;
$$;
