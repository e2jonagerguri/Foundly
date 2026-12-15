-- Help requests: a signed-in user writes to the Foundly team from "Siguria dhe ndihma";
-- admins read them in the admin panel, answer, and close them. The user sees the answer in the app.

create table public.support_requests (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  topic        text not null check (topic in ('post', 'money', 'account', 'other')),
  message      text not null check (char_length(btrim(message)) between 5 and 2000),
  status       text not null default 'open' check (status in ('open', 'answered', 'closed')),
  admin_reply  text check (admin_reply is null or char_length(admin_reply) <= 2000),
  answered_at  timestamptz,
  created_at   timestamptz not null default now()
);
create index support_requests_user_idx on public.support_requests (user_id, created_at desc);
create index support_requests_open_idx on public.support_requests (created_at) where status = 'open';

alter table public.support_requests enable row level security;

-- Users: write their own requests (always open, never with a reply) and read their own.
create policy "users send own help requests" on public.support_requests
  for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'open' and admin_reply is null and answered_at is null);
create policy "users read own help requests" on public.support_requests
  for select to authenticated using ((select auth.uid()) = user_id);

-- Admins: read, answer, close and delete every request.
create policy "admins read help requests" on public.support_requests
  for select to authenticated using ((select private.is_admin()));
create policy "admins answer help requests" on public.support_requests
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete help requests" on public.support_requests
  for delete to authenticated using ((select private.is_admin()));

-- Guard: at most 5 open requests per person (stops flooding), the text and owner never change
-- after sending, and the reply time is set by the database.
create or replace function private.guard_support_request()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.support_requests where user_id = new.user_id and status = 'open') >= 5 then
      raise exception 'Ke tashmë 5 kërkesa të hapura. Prit përgjigjen e ekipit.';
    end if;
    new.message := btrim(new.message);
    return new;
  end if;
  if new.user_id is distinct from old.user_id or new.message is distinct from old.message
     or new.topic is distinct from old.topic or new.created_at is distinct from old.created_at then
    raise exception 'A help request cannot be rewritten';
  end if;
  if new.admin_reply is distinct from old.admin_reply then
    new.answered_at := case when new.admin_reply is null then null else now() end;
  end if;
  return new;
end;
$$;
create trigger support_requests_guard
  before insert or update on public.support_requests
  for each row execute function private.guard_support_request();

grant select, insert, update, delete on public.support_requests to authenticated;
