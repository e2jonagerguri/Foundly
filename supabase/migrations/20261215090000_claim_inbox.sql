-- Answers reach the other person, and a "not matching" answer says what was wrong
-- (run after 20261215080000_claim_lost.sql).
--  * A chat with answers shows up in the post owner's chat list even before any message,
--    moves to the top and counts as unread when answers arrive or are decided.
--  * When the owner says the answers don't match, they mark which ones and can add a short note.

alter table public.claims
  add column if not exists wrong_parts text[],
  add column if not exists reject_note text;
alter table public.claims drop constraint if exists claims_reject_note_len;
alter table public.claims add constraint claims_reject_note_len check (reject_note is null or char_length(reject_note) <= 200);

-- ---------- Send answers: same rules as before, and the chat moves to the top ----------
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
  -- the sender has seen it; the owner gets it as new
  update public.conversations set last_message_at = now(), b_read_at = now() where id = conv;
  return new_id;
end;
$$;

-- ---------- Accept (the post's owner) ----------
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
  update public.conversations set last_message_at = now(), a_read_at = now() where id = cl.conversation_id;
end;
$$;

-- ---------- Doesn't match: which answers, and an optional short note ----------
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
  if cl.status <> 'pending' then raise exception 'Kërkesa është vendosur tashmë'; end if;
  select array_agg(distinct p) into clean_parts from unnest(coalesce(parts, '{}')) p where p in ('answer', 'where', 'when');
  if clean_note is not null and char_length(clean_note) > 200 then raise exception 'Shënimi është shumë i gjatë'; end if;

  update public.claims
     set status = 'rejected', decided_at = now(), wrong_parts = clean_parts, reject_note = clean_note
   where id = claim;
  update public.conversations set last_message_at = now(), a_read_at = now() where id = cl.conversation_id;
end;
$$;

revoke all on function public.reject_claim(bigint, text[], text) from public, anon;
grant execute on function public.reject_claim(bigint, text[], text) to authenticated;

-- ---------- Chat list: chats with answers show up, with the answers' state ----------
drop function if exists public.my_conversations();

create function public.my_conversations()
returns table (
  id bigint,
  item_id bigint,
  item_title text,
  item_kind public.item_kind,
  i_am_owner boolean,
  other_id uuid,
  other_name text,
  last_body text,
  last_sender uuid,
  last_at timestamptz,
  unread integer,
  other_read_at timestamptz,
  other_delivered_at timestamptz,
  claim_status text
)
language sql stable security invoker set search_path = '' as $$
  select c.id,
         c.item_id,
         coalesce(i.title, 'Postim i fshehur'),
         i.kind,
         c.user_a = (select auth.uid()),
         o.id,
         coalesce(o.full_name, 'Përdorues'),
         lm.body,
         lm.sender_id,
         c.last_message_at,
         (select count(*)::int from public.messages m
           where m.conversation_id = c.id
             and m.sender_id <> (select auth.uid())
             and m.created_at > my.read_at)
         + case
             -- the owner has new answers to look at
             when c.user_a = (select auth.uid()) and cl.status = 'pending' and cl.created_at > my.read_at then 1
             -- the sender's answers were decided
             when c.user_b = (select auth.uid()) and cl.status in ('accepted', 'rejected') and cl.decided_at > my.read_at then 1
             else 0
           end,
         case when c.user_a = (select auth.uid()) then c.b_read_at else c.a_read_at end,
         case when c.user_a = (select auth.uid()) then c.b_delivered_at else c.a_delivered_at end,
         cl.status
    from public.conversations c
    cross join lateral (select case when c.user_a = (select auth.uid()) then c.a_read_at else c.b_read_at end as read_at) my
    left join public.items i on i.id = c.item_id
    left join public.profiles o on o.id = case when c.user_a = (select auth.uid()) then c.user_b else c.user_a end
    left join lateral (
      select m.body, m.sender_id from public.messages m
       where m.conversation_id = c.id
       order by m.created_at desc limit 1
    ) lm on true
    left join lateral (
      select x.status, x.created_at, x.decided_at from public.claims x
       where x.conversation_id = c.id and x.status <> 'withdrawn'
       order by x.created_at desc limit 1
    ) cl on true
   where (select auth.uid()) in (c.user_a, c.user_b)
     and (lm.body is not null or cl.status is not null or c.user_b = (select auth.uid()))
   order by c.last_message_at desc;
$$;

revoke execute on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;
