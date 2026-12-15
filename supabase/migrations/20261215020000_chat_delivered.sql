-- Foundly: WhatsApp-style ticks in chat.
--   ✓  sent       the message is saved
--   ✓✓ delivered  the other person's app has received it (they had Foundly open)
--   ✓✓ read       (green) they opened the chat
-- Run once in Supabase after 20261213000000_chat.sql (it also covers 20261215010000_chat_read.sql,
-- so it does not matter whether that one was run). Safe to run again.

alter table public.conversations
  add column if not exists a_delivered_at timestamptz not null default now(),
  add column if not exists b_delivered_at timestamptz not null default now();

-- Called by the app whenever it loads or hears about messages: everything up to now has reached this person.
create or replace function public.mark_delivered()
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations
     set a_delivered_at = case when user_a = (select auth.uid()) then now() else a_delivered_at end,
         b_delivered_at = case when user_b = (select auth.uid()) then now() else b_delivered_at end
   where (select auth.uid()) in (user_a, user_b)
     and last_message_at > case when user_a = (select auth.uid()) then a_delivered_at else b_delivered_at end;
end $$;

-- Reading a chat also means it was delivered.
create or replace function public.mark_conversation_read(p_conversation_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations
     set a_read_at      = case when user_a = (select auth.uid()) then now() else a_read_at end,
         b_read_at      = case when user_b = (select auth.uid()) then now() else b_read_at end,
         a_delivered_at = case when user_a = (select auth.uid()) then now() else a_delivered_at end,
         b_delivered_at = case when user_b = (select auth.uid()) then now() else b_delivered_at end
   where id = p_conversation_id
     and (select auth.uid()) in (user_a, user_b);
end $$;

-- The chat list also says when the other person last received and read the chat.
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
  other_delivered_at timestamptz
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
             and m.created_at > case when c.user_a = (select auth.uid()) then c.a_read_at else c.b_read_at end),
         case when c.user_a = (select auth.uid()) then c.b_read_at else c.a_read_at end,
         case when c.user_a = (select auth.uid()) then c.b_delivered_at else c.a_delivered_at end
    from public.conversations c
    left join public.items i on i.id = c.item_id
    left join public.profiles o on o.id = case when c.user_a = (select auth.uid()) then c.user_b else c.user_a end
    left join lateral (
      select m.body, m.sender_id from public.messages m
       where m.conversation_id = c.id
       order by m.created_at desc limit 1
    ) lm on true
   where (select auth.uid()) in (c.user_a, c.user_b)
     and (lm.body is not null or c.user_b = (select auth.uid()))
   order by c.last_message_at desc;
$$;

revoke execute on function public.my_conversations() from public, anon;
revoke execute on function public.mark_delivered() from public, anon;
revoke execute on function public.mark_conversation_read(bigint) from public, anon;
grant execute on function public.my_conversations() to authenticated;
grant execute on function public.mark_delivered() to authenticated;
grant execute on function public.mark_conversation_read(bigint) to authenticated;

-- Open chats hear about deliveries and reads right away (row-level security limits it to the two people).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations') then
    alter publication supabase_realtime add table public.conversations;
  end if;
end $$;
