-- 17 Report evidence
-- Admins can check a report:
--   * the reporter may share their chat about the post with the team (a checkbox in the report);
--     only then can an admin read that chat, read-only, from the report;
--   * admins see the poster's history: when they joined, their posts, and earlier reports.
-- Nothing changes for chats nobody shared: admins still can't read them.

alter table public.reports add column if not exists share_chat boolean not null default false;
alter table public.reports add column if not exists conversation_id bigint references public.conversations (id) on delete set null;
create index if not exists reports_conversation_idx on public.reports (conversation_id) where conversation_id is not null;

-- A shared chat must be the reporter's own chat about the same post.
create or replace function private.guard_report_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  new.created_at := now();
  if (select count(*) from public.reports where reporter_id = new.reporter_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Ke arritur kufirin e raportimeve për sot.';
  end if;
  if not new.share_chat then
    new.conversation_id := null;
  elsif new.conversation_id is null or not exists (
    select 1 from public.conversations c
     where c.id = new.conversation_id and c.item_id = new.item_id
       and new.reporter_id in (c.user_a, c.user_b)
  ) then
    raise exception 'Biseda nuk mund të ndahet me këtë raport.' using errcode = '42501';
  end if;
  return new;
end $$;

-- The shared chat of one report: messages and the claim answers, oldest first. Admins only.
create or replace function public.admin_report_chat(report bigint)
returns table (kind text, sender_name text, from_reporter boolean, body text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.reports;
begin
  if not private.is_admin() then raise exception 'Vetëm adminët' using errcode = '42501'; end if;
  select * into r from public.reports where id = report;
  if r.id is null or not r.share_chat or r.conversation_id is null then
    raise exception 'Raportuesi nuk e ka ndarë bisedën.' using errcode = '42501';
  end if;
  return query
    select x.kind, x.sender_name, x.from_reporter, x.body, x.created_at from (
      select 'message'::text as kind, coalesce(p.full_name, 'Përdorues') as sender_name, m.sender_id = r.reporter_id as from_reporter, m.body, m.created_at
        from public.messages m left join public.profiles p on p.id = m.sender_id
       where m.conversation_id = r.conversation_id
      union all
      select 'answers', coalesce(p.full_name, 'Përdorues'), cl.claimant_id = r.reporter_id,
             concat_ws(' · ', cl.answer, cl.answer_where, cl.answer_when) || case cl.status when 'accepted' then ' ✓' when 'rejected' then ' ✗' else '' end,
             cl.created_at
        from public.claims cl left join public.profiles p on p.id = cl.claimant_id
       where cl.conversation_id = r.conversation_id and cl.status <> 'withdrawn'
    ) x
    order by x.created_at
    limit 500;
end $$;
revoke all on function public.admin_report_chat(bigint) from public, anon;
grant execute on function public.admin_report_chat(bigint) to authenticated;

-- A poster's history, to judge a report. Admins only.
create or replace function public.admin_poster_history(target uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Vetëm adminët' using errcode = '42501'; end if;
  return (
    select jsonb_build_object(
      'name', p.full_name,
      'joined', p.created_at,
      'blocked', p.is_blocked,
      'posts', (select count(*) from public.items i where i.owner_id = p.id),
      'returned', (select count(*) from public.items i where i.owner_id = p.id and i.status = 'returned'),
      'hidden', (select count(*) from public.items i where i.owner_id = p.id and i.status = 'rejected'),
      'reports', (select count(*) from public.reports r join public.items i on i.id = r.item_id where i.owner_id = p.id),
      'reported_posts', (select count(distinct r.item_id) from public.reports r join public.items i on i.id = r.item_id where i.owner_id = p.id)
    )
    from public.profiles p where p.id = target
  );
end $$;
revoke all on function public.admin_poster_history(uuid) from public, anon;
grant execute on function public.admin_poster_history(uuid) to authenticated;
