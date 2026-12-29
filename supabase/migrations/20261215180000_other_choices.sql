-- 19 Other choices
-- Every time someone picks "Tjetër" (Other) somewhere in the app, one row is saved here:
-- a click when they pick it, and a submit (with what they typed) when they send the form.
-- Admins read the summary in the admin panel ("Tjetër") to decide which options to add.
--
--   context: where it happened
--     category        post category "Tjetër"          value: the item name they wrote
--     city            "Tjetër qytet" in a form          value: the municipality they chose, or what they searched and didn't find
--     city_filter     "Tjetër qytet" in the search filter
--     report_reason   report a post: reason "Tjetër"   value: what they wrote
--     person_reason   report a person: reason "Tjetër" value: what they wrote
--     help_topic      help request topic "Tjetër"       (no text: help messages stay private)
--   kind: 'click' or 'submit'

create table if not exists public.other_choices (
  id         bigint generated always as identity primary key,
  context    text not null check (context in ('category', 'city', 'city_filter', 'report_reason', 'person_reason', 'help_topic')),
  kind       text not null check (kind in ('click', 'submit')),
  value      text check (value is null or char_length(value) <= 200),
  user_id    uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists other_choices_context_idx on public.other_choices (context, created_at desc);
alter table public.other_choices enable row level security;

-- Only admins read it (also visible in the Supabase Table Editor). Nobody writes directly.
drop policy if exists "admins read other choices" on public.other_choices;
create policy "admins read other choices" on public.other_choices for select to authenticated using ((select private.is_admin()));
drop policy if exists "admins delete other choices" on public.other_choices;
create policy "admins delete other choices" on public.other_choices for delete to authenticated using ((select private.is_admin()));
revoke insert, update on public.other_choices from anon, authenticated;

-- The app saves a row through this function: signed in only, short text, at most 300 a day per person.
create or replace function public.log_other_choice(p_context text, p_kind text, p_value text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v text := nullif(btrim(left(coalesce(p_value, ''), 200)), '');
begin
  if uid is null then return; end if;
  if (select count(*) from public.other_choices where user_id = uid and created_at > now() - interval '1 day') >= 300 then return; end if;
  if p_context = 'help_topic' then v := null; end if;
  insert into public.other_choices (context, kind, value, user_id) values (p_context, p_kind, v, uid);
end $$;
revoke all on function public.log_other_choice(text, text, text) from public, anon;
grant execute on function public.log_other_choice(text, text, text) to authenticated;

-- Summary for the admin panel: per place, clicks and submits (all time and last 30 days),
-- and the most common things people typed (same text counted together, ignoring case).
create or replace function public.admin_other_summary()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Vetëm adminët' using errcode = '42501'; end if;
  return jsonb_build_object(
    'totals', coalesce((
      select jsonb_agg(t order by t.context) from (
        select context,
               count(*) filter (where kind = 'click') as clicks,
               count(*) filter (where kind = 'submit') as submits,
               count(*) filter (where kind = 'click' and created_at > now() - interval '30 days') as clicks_30,
               count(*) filter (where kind = 'submit' and created_at > now() - interval '30 days') as submits_30,
               count(distinct user_id) as people
          from public.other_choices group by context
      ) t), '[]'::jsonb),
    'top', coalesce((
      select jsonb_agg(v order by v.context, v.n desc) from (
        select context, value, n, last_at from (
          select context, min(value) as value, count(*) as n, max(created_at) as last_at,
                 row_number() over (partition by context order by count(*) desc, max(created_at) desc) as rk
            from public.other_choices
           where kind = 'submit' and value is not null
           group by context, lower(value)
        ) x where rk <= 15
      ) v), '[]'::jsonb)
  );
end $$;
revoke all on function public.admin_other_summary() from public, anon;
grant execute on function public.admin_other_summary() to authenticated;
