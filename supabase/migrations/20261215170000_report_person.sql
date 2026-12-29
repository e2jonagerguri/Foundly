-- 18 Report a person
-- Besides reporting a post, either person in a chat can now report the other one
-- (e.g. the poster reports someone who asks for money or acts suspiciously).
--   reported_user_id: set for a person report (the other person in the chat), empty for a post report.
--   A person report always names its chat (conversation_id); admins can read that chat only if
--   the reporter ticked "share my chat" (share_chat), as before.

alter table public.reports add column if not exists reported_user_id uuid references public.profiles (id) on delete cascade;
create index if not exists reports_reported_user_idx on public.reports (reported_user_id) where reported_user_id is not null;

-- One report per reporter per post, and separately one per person they report about that post.
alter table public.reports drop constraint if exists reports_item_id_reporter_id_key;
drop index if exists public.reports_one_per_target;
create unique index reports_one_per_target on public.reports (item_id, reporter_id, reported_user_id) nulls not distinct;

-- Post reports: posts you can see. Person reports: the chat is checked in the trigger below
-- (the post may no longer be public, e.g. closed or returned).
drop policy if exists "users file reports" on public.reports;
create policy "users file reports" on public.reports
  for insert to authenticated with check (
    (select auth.uid()) = reporter_id
    and status = 'open' and admin_note is null
    and not (select private.is_blocked())
    and (reported_user_id is not null or exists (select 1 from public.items i where i.id = item_id))
  );

create or replace function private.guard_report_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  new.created_at := now();
  if (select count(*) from public.reports where reporter_id = new.reporter_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Ke arritur kufirin e raportimeve për sot.';
  end if;

  if new.reported_user_id is not null then
    -- a person report: both people must be the two sides of that chat about that post
    if new.reported_user_id = new.reporter_id or new.conversation_id is null or not exists (
      select 1 from public.conversations c
       where c.id = new.conversation_id and c.item_id = new.item_id
         and ((c.user_a = new.reporter_id and c.user_b = new.reported_user_id)
           or (c.user_b = new.reporter_id and c.user_a = new.reported_user_id))
    ) then
      raise exception 'Mund të raportosh vetëm personin me të cilin ke bisedë për këtë postim.' using errcode = '42501';
    end if;
  elsif not new.share_chat then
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

-- The history now also counts reports made against the person themselves (from chats).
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
      'reports', (select count(*) from public.reports r join public.items i on i.id = r.item_id where i.owner_id = p.id and r.reported_user_id is null),
      'reported_posts', (select count(distinct r.item_id) from public.reports r join public.items i on i.id = r.item_id where i.owner_id = p.id and r.reported_user_id is null),
      'person_reports', (select count(*) from public.reports r where r.reported_user_id = p.id)
    )
    from public.profiles p where p.id = target
  );
end $$;
