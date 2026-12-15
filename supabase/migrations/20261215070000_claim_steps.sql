-- Claim with verification, step 2 (run after 20261215060000_claims.sql):
--  * the person who lost the item answers three separate questions:
--    the finder's question (answer), where they lost it (answer_where) and when (answer_when);
--  * in a chat about a FOUND item nobody can write until the finder accepts the answers.

alter table public.claims
  add column if not exists answer_where text,
  add column if not exists answer_when  text;

alter table public.claims drop constraint if exists claims_answer_where_len;
alter table public.claims drop constraint if exists claims_answer_when_len;
alter table public.claims
  add constraint claims_answer_where_len check (answer_where is null or char_length(btrim(answer_where)) between 2 and 200),
  add constraint claims_answer_when_len  check (answer_when  is null or char_length(btrim(answer_when))  between 2 and 200);

-- ---------- Send the answers (the person who lost the item) ----------
drop function if exists public.submit_claim(bigint, text);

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
  if it.kind <> 'found' then raise exception 'Vetëm për sende të gjetura'; end if;
  if it.status <> 'approved' then raise exception 'Ky postim nuk pranon më kërkesa'; end if;
  if exists (select 1 from public.profiles where id = me and is_blocked) then raise exception 'Llogaria jote është bllokuar'; end if;
  if char_length(a) not between 2 and 500 then raise exception 'Përgjigju pyetjes së gjetësit'; end if;
  if char_length(w) not between 2 and 200 then raise exception 'Shkruaj ku e humbe'; end if;
  if char_length(t) not between 2 and 200 then raise exception 'Shkruaj kur e humbe'; end if;
  if exists (select 1 from public.claims where item_id = it.id and status = 'accepted') then
    raise exception 'Gjetësi e ka konfirmuar tashmë pronarin';
  end if;
  select count(*) into tries from public.claims where item_id = it.id and claimant_id = me and status = 'rejected';
  if tries >= 3 then raise exception 'Nuk ke më prova për këtë send'; end if;
  if exists (select 1 from public.claims where item_id = it.id and claimant_id = me and status = 'pending') then
    raise exception 'Përgjigjet e tua presin ende gjetësin';
  end if;

  insert into public.claims (item_id, conversation_id, claimant_id, answer, answer_where, answer_when)
  values (it.id, conv, me, a, w, t)
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.submit_claim(bigint, text, text, text) from public, anon;
grant execute on function public.submit_claim(bigint, text, text, text) to authenticated;

-- ---------- The chat about a found item opens only after the finder accepts ----------
create or replace function private.guard_message_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_kind text;
begin
  if (select auth.uid()) is not null then
    if exists (select 1 from public.profiles where id = (select auth.uid()) and is_blocked) then
      raise exception 'Blocked accounts cannot send messages';
    end if;
    select i.kind into v_kind
      from public.conversations c join public.items i on i.id = c.item_id
     where c.id = new.conversation_id;
    if v_kind = 'found'
       and not exists (select 1 from public.claims where conversation_id = new.conversation_id and status = 'accepted') then
      raise exception 'Biseda hapet pasi gjetësi i konfirmon përgjigjet' using errcode = '42501';
    end if;
  end if;
  new.body := btrim(new.body);
  return new;
end $$;
