-- GDPR / Ligji 06/L-082 (run after 20261215100000_my_posts.sql):
--  * record when a person accepted the terms and privacy policy, and which version;
--  * export_my_data(): everything Foundly holds about the caller, as one JSON (right of access / portability).

alter table public.profiles
  add column if not exists terms_version   text,
  add column if not exists terms_accepted_at timestamptz;

-- New accounts: name/city capped, and the accepted terms version saved from the sign-up form.
create or replace function private.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v text := left(nullif(btrim(new.raw_user_meta_data ->> 'terms_version'), ''), 20);
begin
  insert into public.profiles (id, full_name, city, terms_version, terms_accepted_at)
  values (new.id,
          left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80),
          left(nullif(btrim(new.raw_user_meta_data ->> 'city'), ''), 60),
          v,
          case when v is not null then now() end);
  return new;
end;
$$;

-- Existing users accept the current version from the app (Settings / a prompt). Only their own row, only these two columns.
create or replace function public.accept_terms(version text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'Hyr përsëri' using errcode = '42501'; end if;
  update public.profiles
     set terms_version = left(btrim(version), 20), terms_accepted_at = now()
   where id = (select auth.uid());
end;
$$;
revoke all on function public.accept_terms(text) from public, anon;
grant execute on function public.accept_terms(text) to authenticated;

-- Everything about the caller, in one JSON document.
create or replace function public.export_my_data()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'Hyr përsëri' using errcode = '42501'; end if;
  return jsonb_build_object(
    'exported_at', now(),
    'account', (
      select jsonb_build_object(
        'id', p.id, 'full_name', p.full_name, 'city', p.city, 'role', p.role,
        'email', u.email, 'created_at', p.created_at, 'last_sign_in_at', u.last_sign_in_at,
        'terms_version', p.terms_version, 'terms_accepted_at', p.terms_accepted_at)
      from public.profiles p join auth.users u on u.id = p.id where p.id = me),
    'posts', coalesce((
      select jsonb_agg(to_jsonb(i) - 'owner_id' order by i.created_at)
      from public.items i where i.owner_id = me), '[]'::jsonb),
    'chats', coalesce((
      select jsonb_agg(jsonb_build_object(
        'conversation_id', c.id,
        'post_id', c.item_id,
        'with', (select o.full_name from public.profiles o where o.id = case when c.user_a = me then c.user_b else c.user_a end),
        'messages', coalesce((
          select jsonb_agg(jsonb_build_object('from_me', m.sender_id = me, 'body', m.body, 'sent_at', m.created_at) order by m.created_at)
          from public.messages m where m.conversation_id = c.id), '[]'::jsonb)
      ) order by c.id)
      from public.conversations c where me in (c.user_a, c.user_b)), '[]'::jsonb),
    'verification_answers_sent', coalesce((
      select jsonb_agg(jsonb_build_object(
        'post_id', x.item_id, 'answer', x.answer, 'where', x.answer_where, 'when', x.answer_when,
        'status', x.status, 'sent_at', x.created_at, 'decided_at', x.decided_at) order by x.created_at)
      from public.claims x where x.claimant_id = me), '[]'::jsonb),
    'reports_filed', coalesce((
      select jsonb_agg(jsonb_build_object('post_id', r.item_id, 'reason', r.reason, 'comment', r.comment, 'status', r.status, 'created_at', r.created_at) order by r.created_at)
      from public.reports r where r.reporter_id = me), '[]'::jsonb),
    'help_requests', coalesce((
      select jsonb_agg(jsonb_build_object('topic', s.topic, 'message', s.message, 'status', s.status, 'reply', s.admin_reply, 'created_at', s.created_at) order by s.created_at)
      from public.support_requests s where s.user_id = me), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
