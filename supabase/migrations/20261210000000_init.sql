-- Foundly – initial schema
-- Roles: every account is a normal user ("user"). Admins are promoted manually
-- (see bottom of file). Users can never change their own role.

create extension if not exists "pgcrypto";

-- ---------- Types ----------
create type public.user_role    as enum ('user', 'admin');
create type public.item_kind    as enum ('lost', 'found');          -- E kam humbur / E kam gjetur
create type public.item_status  as enum ('pending', 'approved', 'rejected', 'returned');
create type public.item_holder  as enum ('finder', 'police', 'business'); -- Ku ndodhet sendi tani
create type public.report_status as enum ('open', 'closed');

-- ---------- Profiles (1 row per auth user) ----------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  city        text,
  role        public.user_role not null default 'user',
  is_blocked  boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ---------- Items (lost or found posts) ----------
create table public.items (
  id                     bigint generated always as identity primary key,
  owner_id               uuid not null references public.profiles (id) on delete cascade,
  kind                   public.item_kind not null,
  title                  text not null check (char_length(title) between 2 and 120),
  category               text not null default 'tjeter',
  description            text not null default '',
  city                   text not null,
  location_text          text,
  lat                    double precision,
  lng                    double precision,
  happened_at            timestamptz,
  photos                 text[] not null default '{}',
  -- found-only fields
  current_holder         public.item_holder,
  verification_question  text,
  hide_personal_details  boolean not null default false,
  status                 public.item_status not null default 'pending',
  created_at             timestamptz not null default now()
);
create index items_owner_id_idx on public.items (owner_id);
create index items_feed_idx on public.items (status, city, created_at desc);

-- ---------- Conversations & messages ----------
create table public.conversations (
  id          bigint generated always as identity primary key,
  item_id     bigint not null references public.items (id) on delete cascade,
  user_a      uuid not null references public.profiles (id) on delete cascade, -- item owner
  user_b      uuid not null references public.profiles (id) on delete cascade, -- the other person
  created_at  timestamptz not null default now(),
  unique (item_id, user_a, user_b),
  check (user_a <> user_b)
);
create index conversations_user_a_idx on public.conversations (user_a);
create index conversations_user_b_idx on public.conversations (user_b);

create table public.messages (
  id               bigint generated always as identity primary key,
  conversation_id  bigint not null references public.conversations (id) on delete cascade,
  sender_id        uuid not null references public.profiles (id) on delete cascade,
  body             text not null check (char_length(body) between 1 and 2000),
  created_at       timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index messages_sender_idx on public.messages (sender_id);

-- ---------- Reports (users flag bad posts) ----------
create table public.reports (
  id           bigint generated always as identity primary key,
  item_id      bigint not null references public.items (id) on delete cascade,
  reporter_id  uuid not null references public.profiles (id) on delete cascade,
  reason       text not null,
  comment      text,
  status       public.report_status not null default 'open',
  admin_note   text,
  created_at   timestamptz not null default now(),
  unique (item_id, reporter_id)
);
create index reports_item_idx on public.reports (item_id);
create index reports_reporter_idx on public.reports (reporter_id);
create index reports_open_idx on public.reports (created_at desc) where status = 'open';

-- ---------- Helper: is the current user an admin? ----------
-- Lives in a private schema (not exposed by the API), so it can only be used inside policies.
create schema if not exists private;
create or replace function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and not is_blocked
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- ---------- Create a profile automatically on sign-up ----------
-- Role is ALWAYS 'user' here, whatever the client sends.
create or replace function private.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, city)
  values (new.id,
          coalesce(new.raw_user_meta_data ->> 'full_name', ''),
          new.raw_user_meta_data ->> 'city');
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------- Guard rails enforced in the database (not just in the app) ----------
-- Only admins may change someone's role or block status.
create or replace function private.guard_profile_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if (new.role is distinct from old.role or new.is_blocked is distinct from old.is_blocked)
     and (select auth.uid()) is not null   -- app requests; the SQL editor is allowed
     and not private.is_admin() then
    raise exception 'Only admins can change role or block status';
  end if;
  return new;
end;
$$;
create trigger profiles_guard
  before update on public.profiles
  for each row execute function private.guard_profile_update();

-- Only admins may approve/reject; owners may only mark their item as returned.
create or replace function private.guard_item_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and (select auth.uid()) is not null
     and not private.is_admin()
     and new.status <> 'returned' then
    raise exception 'Only admins can approve or reject posts';
  end if;
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Owner cannot be changed';
  end if;
  return new;
end;
$$;
create trigger items_guard
  before update on public.items
  for each row execute function private.guard_item_update();

-- Blocked users cannot post.
create or replace function private.guard_item_insert()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles where id = new.owner_id and is_blocked) then
    raise exception 'Blocked accounts cannot post';
  end if;
  return new;
end;
$$;
create trigger items_insert_guard
  before insert on public.items
  for each row execute function private.guard_item_insert();

-- ---------- Row Level Security ----------
alter table public.profiles      enable row level security;
alter table public.items         enable row level security;
alter table public.conversations enable row level security;
alter table public.messages      enable row level security;
alter table public.reports       enable row level security;

-- profiles
create policy "profiles readable by signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "users update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "admins update any profile" on public.profiles
  for update to authenticated using ((select private.is_admin()));

-- items: everyone sees approved posts; owners see their own; admins see all
create policy "approved items are public" on public.items
  for select to anon, authenticated using (status in ('approved', 'returned'));
create policy "owners see own items" on public.items
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "admins see all items" on public.items
  for select to authenticated using ((select private.is_admin()));
create policy "users create own pending items" on public.items
  for insert to authenticated
  with check ((select auth.uid()) = owner_id and status = 'pending');
create policy "owners update own items" on public.items
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "admins update any item" on public.items
  for update to authenticated using ((select private.is_admin()));
create policy "owners or admins delete items" on public.items
  for delete to authenticated
  using ((select auth.uid()) = owner_id or (select private.is_admin()));

-- conversations: only the two participants (and admins)
create policy "participants see conversation" on public.conversations
  for select to authenticated
  using ((select auth.uid()) in (user_a, user_b) or (select private.is_admin()));
create policy "start conversation as participant" on public.conversations
  for insert to authenticated with check ((select auth.uid()) = user_b);

-- messages
create policy "participants read messages" on public.messages
  for select to authenticated using (
    exists (select 1 from public.conversations c
            where c.id = conversation_id
              and (select auth.uid()) in (c.user_a, c.user_b))
    or (select private.is_admin()));
create policy "participants send messages" on public.messages
  for insert to authenticated with check (
    sender_id = (select auth.uid())
    and exists (select 1 from public.conversations c
                where c.id = conversation_id
                  and (select auth.uid()) in (c.user_a, c.user_b)));

-- reports: users file them, only admins read/handle them
create policy "users file reports" on public.reports
  for insert to authenticated with check ((select auth.uid()) = reporter_id);
create policy "reporters see own reports" on public.reports
  for select to authenticated using ((select auth.uid()) = reporter_id);
create policy "admins manage reports" on public.reports
  for all to authenticated using ((select private.is_admin()));

-- ---------- Making someone an admin ----------
-- Run this in the Supabase SQL editor (never from the app):
--   update public.profiles set role = 'admin' where id = '<user-uuid>';
