-- Verification for LOST posts too (run after 20261215070000_claim_steps.sql).
-- The person who opened the chat (user_b) always answers three questions and the post's owner decides:
--   * found post: the person who lost it answers the finder's question, where and when they lost it;
--   * lost post:  the person who says they found it answers the owner's question (or describes a detail),
--                 where and when they found it.
-- Nobody can write in the chat until the post's owner accepts the answers.

create or replace function public.submit_claim(conv bigint, answer_text text, where_text text, when_text text)
returns bigint
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  c public.conversations;
  it public.items;
  a text := btrim(coalesce(answer_text, ''));
  w text := btrim(coalesce(where_text, ''));
  t text := btrim(coalesce(when_text, ''));
  tries int;
  new_id bigint;
begin
  if me is null then raise exception 'Hyr përsëri' using errcode = '42501'; end if;
  select * into c from public.conversations where id = conv;
  if not found or c.user_b <> me then raise exception 'Biseda nuk u gjet'; end if;
  select * into it from public.items where id = c.item_id;
  if it.status <> 'approved' then raise exception 'Ky postim nuk pranon më kërkesa'; end if;
  if exists (select 1 from public.profiles where id = me and is_blocked) then raise exception 'Llogaria jote është bllokuar'; end if;
  if char_length(a) not between 2 and 500 then raise exception 'Përgjigju pyetjes së parë'; end if;
  if char_length(w) not between 2 and 200 then raise exception 'Shkruaj vendin'; end if;
  if char_length(t) not between 2 and 200 then raise exception 'Shkruaj kohën'; end if;
  if exists (select 1 from public.claims where item_id = it.id and status = 'accepted') then
    raise exception 'Ky send e ka gjetur tashmë pronarin';
  end if;
  select count(*) into tries from public.claims where item_id = it.id and claimant_id = me and status = 'rejected';
  if tries >= 3 then raise exception 'Nuk ke më prova për këtë send'; end if;
  if exists (select 1 from public.claims where item_id = it.id and claimant_id = me and status = 'pending') then
    raise exception 'Përgjigjet e tua presin ende përgjigje';
  end if;

  insert into public.claims (item_id, conversation_id, claimant_id, answer, answer_where, answer_when)
  values (it.id, conv, me, a, w, t)
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.submit_claim(bigint, text, text, text) from public, anon;
grant execute on function public.submit_claim(bigint, text, text, text) to authenticated;

-- Every chat (lost or found) opens only after the post's owner accepts the answers in it.
create or replace function private.guard_message_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    if exists (select 1 from public.profiles where id = (select auth.uid()) and is_blocked) then
      raise exception 'Blocked accounts cannot send messages';
    end if;
    if not exists (select 1 from public.claims where conversation_id = new.conversation_id and status = 'accepted') then
      raise exception 'Biseda hapet pasi të konfirmohen përgjigjet' using errcode = '42501';
    end if;
  end if;
  new.body := btrim(new.body);
  return new;
end $$;

-- The post's owner decides (the finder on a found post, the person who lost it on a lost post).
create or replace function public.decide_claim(claim bigint, accept boolean)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  cl public.claims;
begin
  select * into cl from public.claims where id = claim for update;
  if not found then raise exception 'Kërkesa nuk u gjet'; end if;
  if not exists (select 1 from public.items where id = cl.item_id and owner_id = me) then
    raise exception 'Vetëm pronari i postimit vendos' using errcode = '42501';
  end if;
  if cl.status <> 'pending' then raise exception 'Kërkesa është vendosur tashmë'; end if;

  update public.claims set status = case when accept then 'accepted' else 'rejected' end, decided_at = now() where id = claim;
  if accept then
    update public.claims set status = 'rejected', decided_at = now()
     where item_id = cl.item_id and status = 'pending' and id <> claim;
  end if;
end;
$$;
