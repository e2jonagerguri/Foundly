-- Foundly: in-app chat between a post's owner and the person who writes about it.
-- Builds on the conversations and messages tables from 20261210000000_init.sql.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.

-- ---------- Read markers and ordering ----------
alter table public.conversations
  add column if not exists a_read_at       timestamptz not null default now(),  -- owner (user_a) read up to here
  add column if not exists b_read_at       timestamptz not null default now(),  -- writer (user_b) read up to here
  add column if not exists last_message_at timestamptz not null default now();

create index if not exists conversations_last_message_idx on public.conversations (last_message_at desc);
create index if not exists conversations_item_idx on public.conversations (item_id);

-- ---------- Guards ----------
-- A conversation is always with the post's owner, about a published post, started by someone who is not blocked.
create or replace function private.guard_conversation_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_owner  uuid;
  v_status public.item_status;
begin
  if (select auth.uid()) is null then return new; end if;  -- SQL editor / service role
  select owner_id, status into v_owner, v_status from public.items where id = new.item_id;
  if v_owner is null or v_owner <> new.user_a then
    raise exception 'A conversation must be with the post''s owner';
  end if;
  if v_status <> 'approved' then
    raise exception 'You can only write about a published post';
  end if;
  if exists (select 1 from public.profiles where id = (select auth.uid()) and is_blocked) then
    raise exception 'Blocked accounts cannot send messages';
  end if;
  return new;
end $$;

drop trigger if exists guard_conversation_insert on public.conversations;
create trigger guard_conversation_insert before insert on public.conversations
  for each row execute function private.guard_conversation_insert();

-- Blocked users cannot send; every message moves its conversation to the top and marks it read for the sender.
create or replace function private.guard_message_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and exists (select 1 from public.profiles where id = (select auth.uid()) and is_blocked) then
    raise exception 'Blocked accounts cannot send messages';
  end if;
  new.body := btrim(new.body);
  return new;
end $$;

drop trigger if exists guard_message_insert on public.messages;
create trigger guard_message_insert before insert on public.messages
  for each row execute function private.guard_message_insert();

create or replace function private.after_message_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations c
     set last_message_at = new.created_at,
         a_read_at = case when c.user_a = new.sender_id then new.created_at else c.a_read_at end,
         b_read_at = case when c.user_b = new.sender_id then new.created_at else c.b_read_at end
   where c.id = new.conversation_id;
  return null;
end $$;

drop trigger if exists after_message_insert on public.messages;
create trigger after_message_insert after insert on public.messages
  for each row execute function private.after_message_insert();

-- ---------- Functions the app calls ----------
-- Opens (or reuses) the conversation about a post. Returns its id.
create or replace function public.start_conversation(p_item_id bigint)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  v_owner uuid;
  v_id    bigint;
begin
  select owner_id into v_owner from public.items where id = p_item_id;
  if v_owner is null then raise exception 'Post not found'; end if;
  if v_owner = (select auth.uid()) then raise exception 'This is your own post'; end if;

  select id into v_id from public.conversations
   where item_id = p_item_id and user_a = v_owner and user_b = (select auth.uid());
  if v_id is not null then return v_id; end if;

  insert into public.conversations (item_id, user_a, user_b)
  values (p_item_id, v_owner, (select auth.uid()))
  returning id into v_id;
  return v_id;
end $$;

-- Marks a conversation read for the caller (only the two participants can).
create or replace function public.mark_conversation_read(p_conversation_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations
     set a_read_at = case when user_a = (select auth.uid()) then now() else a_read_at end,
         b_read_at = case when user_b = (select auth.uid()) then now() else b_read_at end
   where id = p_conversation_id
     and (select auth.uid()) in (user_a, user_b);
end $$;

-- The caller's conversations, newest first, with the other person, the post, the last message and unread count.
create or replace function public.my_conversations()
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
  unread integer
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
             and m.created_at > case when c.user_a = (select auth.uid()) then c.a_read_at else c.b_read_at end)
    from public.conversations c
    left join public.items i on i.id = c.item_id
    left join public.profiles o on o.id = case when c.user_a = (select auth.uid()) then c.user_b else c.user_a end
    left join lateral (
      select m.body, m.sender_id from public.messages m
       where m.conversation_id = c.id
       order by m.created_at desc limit 1
    ) lm on true
   where (select auth.uid()) in (c.user_a, c.user_b)
     -- an opened chat with no message yet shows only for the person who opened it
     and (lm.body is not null or c.user_b = (select auth.uid()))
   order by c.last_message_at desc;
$$;

revoke execute on function public.start_conversation(bigint) from public, anon;
revoke execute on function public.mark_conversation_read(bigint) from public, anon;
revoke execute on function public.my_conversations() from public, anon;
grant execute on function public.start_conversation(bigint) to authenticated;
grant execute on function public.mark_conversation_read(bigint) to authenticated;
grant execute on function public.my_conversations() to authenticated;

-- ---------- Live updates ----------
-- New messages reach open chats instantly (row-level security still decides who receives them).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
