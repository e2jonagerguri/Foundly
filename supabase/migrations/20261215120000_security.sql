-- Security hardening from the attacker-style review (run after 20261215110000_gdpr.sql).
-- Every rule here is enforced by the database, so it holds even for someone calling the API directly.

-- ============ 1. Lengths: no 100 000-character names or descriptions ============
-- NOT VALID: existing rows are left alone, every new or changed row is checked.
alter table public.profiles drop constraint if exists profiles_name_len, drop constraint if exists profiles_city_len;
alter table public.profiles
  add constraint profiles_name_len check (char_length(full_name) <= 80) not valid,
  add constraint profiles_city_len check (city is null or char_length(city) <= 60) not valid;

alter table public.items
  drop constraint if exists items_description_len, drop constraint if exists items_location_len,
  drop constraint if exists items_category_len, drop constraint if exists items_city_len,
  drop constraint if exists items_question_len;
alter table public.items
  add constraint items_description_len check (char_length(description) <= 2000) not valid,
  add constraint items_location_len check (location_text is null or char_length(location_text) <= 200) not valid,
  add constraint items_category_len check (char_length(category) <= 40) not valid,
  add constraint items_city_len check (char_length(city) <= 60) not valid,
  add constraint items_question_len check (verification_question is null or char_length(verification_question) <= 200) not valid;
-- Documents (ID cards, passports, licences) never get photos: names and personal numbers must not be public.
alter table public.items drop constraint if exists items_no_document_photos;
alter table public.items add constraint items_no_document_photos check (category <> 'dokumente' or cardinality(photos) = 0) not valid;

alter table public.reports drop constraint if exists reports_reason_len, drop constraint if exists reports_comment_len;
alter table public.reports
  add constraint reports_reason_len check (char_length(reason) <= 100) not valid,
  add constraint reports_comment_len check (comment is null or char_length(comment) <= 500) not valid;

-- ============ 2. Profiles: what others can see, what you can change ============
-- Others see only the public card (id, name, city, member since); role, block status and terms stay private.
revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, city, created_at) on public.profiles to authenticated;

-- Rules that ask "is the caller blocked?" use this, since the column itself is no longer readable.
create or replace function private.is_blocked()
returns boolean language sql stable security definer set search_path = ''
as $$ select coalesce((select is_blocked from public.profiles where id = (select auth.uid())), false) $$;
revoke all on function private.is_blocked() from public, anon;
grant execute on function private.is_blocked() to authenticated;

-- Photo uploads: own folder, not when blocked (same rule as before, using the helper).
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'objects') then
    execute 'drop policy if exists "item photos: upload into own folder" on storage.objects';
    execute $p$
      create policy "item photos: upload into own folder" on storage.objects
        for insert to authenticated
        with check (
          bucket_id = 'item-photos'
          and (storage.foldername(name))[1] = (select auth.uid())::text
          and not (select private.is_blocked())
          -- at most 60 photos per person (20 posts x 3), so nobody can fill the storage
          and (select count(*) from storage.objects o
                where o.bucket_id = 'item-photos'
                  and (storage.foldername(o.name))[1] = (select auth.uid())::text) < 60
        )
    $p$;
  end if;
end $$;

-- Your own full profile (the app loads this after signing in).
create or replace function public.my_profile()
returns setof public.profiles
language sql stable security definer set search_path = ''
as $$ select * from public.profiles where id = (select auth.uid()) $$;
revoke all on function public.my_profile() from public, anon;
grant execute on function public.my_profile() to authenticated;

-- Admin: every profile with all columns (the old listProfiles).
create or replace function public.admin_profiles()
returns setof public.profiles
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Vetëm adminët' using errcode = '42501'; end if;
  return query select * from public.profiles order by created_at desc limit 500;
end $$;
revoke all on function public.admin_profiles() from public, anon;
grant execute on function public.admin_profiles() to authenticated;

create or replace function private.reserved_name(n text)
returns boolean language sql immutable set search_path = ''
as $$ select coalesce(n, '') ~* '(admin|foundly|moderator|support|ndihm[eë] foundly)' $$;

create or replace function private.guard_profile_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or private.is_admin() then
    return new; -- SQL editor, server code and admins
  end if;
  if new.role is distinct from old.role or new.is_blocked is distinct from old.is_blocked then
    raise exception 'Vetëm adminët ndryshojnë rolin ose bllokimin' using errcode = '42501';
  end if;
  if old.is_blocked then
    raise exception 'Llogaria jote është bllokuar' using errcode = '42501';
  end if;
  if new.created_at is distinct from old.created_at then
    raise exception 'Nuk lejohet' using errcode = '42501';
  end if;
  if (new.terms_version, new.terms_accepted_at) is distinct from (old.terms_version, old.terms_accepted_at)
     and coalesce(current_setting('foundly.accepting_terms', true), '') <> '1' then
    raise exception 'Nuk lejohet' using errcode = '42501';
  end if;
  if new.full_name is distinct from old.full_name and private.reserved_name(new.full_name) then
    raise exception 'Ky emër nuk lejohet';
  end if;
  return new;
end;
$$;

create or replace function public.accept_terms(version text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'Hyr përsëri' using errcode = '42501'; end if;
  perform set_config('foundly.accepting_terms', '1', true);
  update public.profiles
     set terms_version = left(btrim(version), 20), terms_accepted_at = now()
   where id = (select auth.uid());
end;
$$;

-- New accounts can't call themselves "Admin" or "Foundly" either.
create or replace function private.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v text := left(nullif(btrim(new.raw_user_meta_data ->> 'terms_version'), ''), 20);
  n text := left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80);
begin
  if private.reserved_name(n) then n := ''; end if;
  insert into public.profiles (id, full_name, city, terms_version, terms_accepted_at)
  values (new.id, n, left(nullif(btrim(new.raw_user_meta_data ->> 'city'), ''), 60), v, case when v is not null then now() end);
  return new;
end;
$$;

-- ============ 3. Items: no back-dating, no editing while blocked, spam limits ============
create or replace function private.guard_item_insert()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then return new; end if;
  if exists (select 1 from public.profiles where id = new.owner_id and is_blocked) then
    raise exception 'Llogaria jote është bllokuar' using errcode = '42501';
  end if;
  new.created_at := now();
  if (select count(*) from public.items where owner_id = new.owner_id and status = 'pending') >= 10 then
    raise exception 'Ke shumë postime që presin miratimin. Prit sa të kontrollohen.';
  end if;
  if (select count(*) from public.items where owner_id = new.owner_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Ke arritur kufirin e postimeve për sot. Provo nesër.';
  end if;
  return new;
end;
$$;

create or replace function private.guard_item_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Owner cannot be changed';
  end if;
  if (select auth.uid()) is null or private.is_admin() then
    return new;
  end if;
  if exists (select 1 from public.profiles where id = (select auth.uid()) and is_blocked) then
    raise exception 'Llogaria jote është bllokuar' using errcode = '42501';
  end if;
  if new.created_at is distinct from old.created_at then
    raise exception 'Nuk lejohet' using errcode = '42501';
  end if;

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
    new.status := 'pending';
    return new;
  end if;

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

-- ============ 4. Chats: server time only, no hints about other people's posts or chats ============
create or replace function private.guard_conversation_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_owner  uuid;
  v_status text;
begin
  if (select auth.uid()) is null then return new; end if;
  select owner_id, status::text into v_owner, v_status from public.items where id = new.item_id;
  -- one answer for "doesn't exist", "not published" and "wrong owner", so nothing leaks
  if v_owner is null or v_owner <> new.user_a or v_status <> 'approved' or new.user_b <> (select auth.uid()) then
    raise exception 'Ky postim nuk pranon mesazhe' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles where id = (select auth.uid()) and is_blocked) then
    raise exception 'Llogaria jote është bllokuar' using errcode = '42501';
  end if;
  -- timestamps are the server's, never the caller's
  new.created_at := now();
  new.last_message_at := now();
  new.a_read_at := now() - interval '1 second';
  new.b_read_at := now();
  new.a_delivered_at := now() - interval '1 second';
  new.b_delivered_at := now();
  return new;
end $$;

create or replace function private.guard_message_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is not null then
    -- not your chat: the same answer whatever the chat holds
    if not exists (select 1 from public.conversations c where c.id = new.conversation_id and me in (c.user_a, c.user_b)) then
      raise exception 'Nuk ke leje për këtë veprim' using errcode = '42501';
    end if;
    if exists (select 1 from public.profiles where id = me and is_blocked) then
      raise exception 'Llogaria jote është bllokuar' using errcode = '42501';
    end if;
    if not exists (select 1 from public.claims where conversation_id = new.conversation_id and status = 'accepted') then
      raise exception 'Biseda hapet pasi të konfirmohen përgjigjet' using errcode = '42501';
    end if;
    if (select count(*) from public.messages where sender_id = me and created_at > now() - interval '1 minute') >= 30 then
      raise exception 'Po dërgon shumë shpejt. Prit pak.';
    end if;
    new.created_at := now();
  end if;
  new.body := btrim(new.body);
  return new;
end $$;

-- ============ 5. Reports and help requests: only fair inputs, not while blocked ============
drop policy if exists "users file reports" on public.reports;
create policy "users file reports" on public.reports
  for insert to authenticated with check (
    (select auth.uid()) = reporter_id
    and status = 'open' and admin_note is null
    and not (select private.is_blocked())
    -- only posts you can see (RLS on items applies here)
    and exists (select 1 from public.items i where i.id = item_id)
  );

create or replace function private.guard_report_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  new.created_at := now();
  if (select count(*) from public.reports where reporter_id = new.reporter_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Ke arritur kufirin e raportimeve për sot.';
  end if;
  return new;
end $$;
drop trigger if exists guard_report_insert on public.reports;
create trigger guard_report_insert before insert on public.reports for each row execute function private.guard_report_insert();

drop policy if exists "users send own help requests" on public.support_requests;
create policy "users send own help requests" on public.support_requests
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id and status = 'open' and admin_reply is null and answered_at is null
    and not (select private.is_blocked())
  );

-- ============ 6. Claims: withdrawn answers stay private, no double accept, no endless retries ============
drop policy if exists "claimant, finder and admins read claims" on public.claims;
create policy "claimant, finder and admins read claims" on public.claims
  for select to authenticated using (
    (select auth.uid()) = claimant_id
    or (status <> 'withdrawn' and exists (select 1 from public.items i where i.id = item_id and i.owner_id = (select auth.uid())))
    or (select private.is_admin())
  );

create or replace function public.decide_claim(claim bigint, accept boolean)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  cl public.claims;
begin
  select * into cl from public.claims where id = claim;
  if not found then raise exception 'Kërkesa nuk u gjet'; end if;
  -- lock the post so two answers can't be accepted at the same moment
  perform 1 from public.items where id = cl.item_id and owner_id = me for update;
  if not found then raise exception 'Vetëm pronari i postimit vendos' using errcode = '42501'; end if;
  if exists (select 1 from public.profiles where id = me and is_blocked) then raise exception 'Llogaria jote është bllokuar' using errcode = '42501'; end if;
  select * into cl from public.claims where id = claim for update;
  if cl.status <> 'pending' then raise exception 'Kërkesa është vendosur tashmë'; end if;
  if accept and exists (select 1 from public.claims where item_id = cl.item_id and status = 'accepted') then
    raise exception 'Ky send e ka gjetur tashmë pronarin';
  end if;

  update public.claims set status = case when accept then 'accepted' else 'rejected' end, decided_at = now() where id = claim;
  if accept then
    update public.claims set status = 'rejected', decided_at = now()
     where item_id = cl.item_id and status = 'pending' and id <> claim;
  end if;
  update public.conversations set last_message_at = now(), a_read_at = now() where id = cl.conversation_id;
end;
$$;

create or replace function public.reject_claim(claim bigint, parts text[], note text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  cl public.claims;
  clean_parts text[];
  clean_note text := nullif(btrim(coalesce(note, '')), '');
begin
  select * into cl from public.claims where id = claim for update;
  if not found then raise exception 'Kërkesa nuk u gjet'; end if;
  if not exists (select 1 from public.items where id = cl.item_id and owner_id = me) then
    raise exception 'Vetëm pronari i postimit vendos' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles where id = me and is_blocked) then raise exception 'Llogaria jote është bllokuar' using errcode = '42501'; end if;
  if cl.status <> 'pending' then raise exception 'Kërkesa është vendosur tashmë'; end if;
  select array_agg(distinct p) into clean_parts from unnest(coalesce(parts, '{}')) p where p in ('answer', 'where', 'when');
  if clean_note is not null and char_length(clean_note) > 200 then raise exception 'Shënimi është shumë i gjatë'; end if;

  update public.claims
     set status = 'rejected', decided_at = now(), wrong_parts = clean_parts, reject_note = clean_note
   where id = claim;
  update public.conversations set last_message_at = now(), a_read_at = now() where id = cl.conversation_id;
end;
$$;

-- At most 6 sends per post per person (withdrawing and sending again counts), so the owner isn't flooded.
create or replace function private.guard_claim_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.claims where item_id = new.item_id and claimant_id = new.claimant_id) >= 6 then
    raise exception 'Ke dërguar shumë herë përgjigje për këtë send.';
  end if;
  return new;
end $$;
drop trigger if exists guard_claim_insert on public.claims;
create trigger guard_claim_insert before insert on public.claims for each row execute function private.guard_claim_insert();

-- ============ 7. "Typing…" only between the two people in a chat ============
-- Realtime private channels: only participants may listen to or send on typing:<conversation id>.
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'realtime' and table_name = 'messages') then
    execute 'drop policy if exists "chat participants: typing (read)" on realtime.messages';
    execute 'drop policy if exists "chat participants: typing (send)" on realtime.messages';
    execute $p$
      create policy "chat participants: typing (read)" on realtime.messages
        for select to authenticated using (
          realtime.topic() ~ '^typing:[0-9]+$'
          and exists (select 1 from public.conversations c
                      where c.id = split_part(realtime.topic(), ':', 2)::bigint
                        and (select auth.uid()) in (c.user_a, c.user_b)))
    $p$;
    execute $p$
      create policy "chat participants: typing (send)" on realtime.messages
        for insert to authenticated with check (
          realtime.topic() ~ '^typing:[0-9]+$'
          and exists (select 1 from public.conversations c
                      where c.id = split_part(realtime.topic(), ':', 2)::bigint
                        and (select auth.uid()) in (c.user_a, c.user_b)))
    $p$;
  end if;
end $$;
