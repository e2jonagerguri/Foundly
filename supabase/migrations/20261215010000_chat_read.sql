-- Foundly: read receipts in chat ("Lexuar").
-- Run once in Supabase after 20261213000000_chat.sql: SQL Editor -> New query -> paste -> Run. Safe to run again.

-- The chat list now also says when the other person last read the chat.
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
  other_read_at timestamptz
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
         case when c.user_a = (select auth.uid()) then c.b_read_at else c.a_read_at end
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
grant execute on function public.my_conversations() to authenticated;

-- An open chat hears when the other person reads it (row-level security limits it to the two people).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations') then
    alter publication supabase_realtime add table public.conversations;
  end if;
end $$;
