-- Claim with verification: in the chat about a FOUND item, the person who lost it answers the
-- finder's verification question (or describes a detail only the owner knows). The finder sees the
-- answer and decides: it matches (accepted) or it doesn't (rejected). Only those two people and the
-- admins can read the answer. All changes go through the functions below.

create table public.claims (
  id               bigint generated always as identity primary key,
  item_id          bigint not null references public.items (id) on delete cascade,
  conversation_id  bigint not null references public.conversations (id) on delete cascade,
  claimant_id      uuid not null references public.profiles (id) on delete cascade,
  answer           text not null check (char_length(btrim(answer)) between 2 and 500),
  status           text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'withdrawn')),
  decided_at       timestamptz,
  created_at       timestamptz not null default now()
);
create index claims_conversation_idx on public.claims (conversation_id, created_at desc);
create index claims_item_idx on public.claims (item_id);
create index claims_claimant_idx on public.claims (claimant_id);
-- one open claim per person per item
create unique index claims_one_pending on public.claims (item_id, claimant_id) where status = 'pending';

alter table public.claims enable row level security;

create policy "claimant, finder and admins read claims" on public.claims
  for select to authenticated using (
    (select auth.uid()) = claimant_id
    or exists (select 1 from public.items i where i.id = item_id and i.owner_id = (select auth.uid()))
    or (select private.is_admin())
  );
-- no insert/update/delete policies: only the security-definer functions below change claims
grant select on public.claims to authenticated;

-- ---------- Send an answer (the person who lost the item) ----------
create or replace function public.submit_claim(conv bigint, answer_text text)
returns bigint
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  c public.conversations;
  it public.items;
  clean text := btrim(coalesce(answer_text, ''));
  tries int;
  new_id bigint;
begin
  if me is null then raise exception 'Hyr përsëri' using errcode = '42501'; end if;
  select * into c from public.conversations where id = conv;
  if not found or c.user_b <> me then raise exception 'Biseda nuk u gjet'; end if;
  select * into it from public.items where id = c.item_id;
  if it.kind <> 'found' then raise exception 'Vetëm për sende të gjetura'; end if;
  if it.status <> 'approved' then raise exception 'Ky postim nuk pranon më kërkesa'; end if;
  if exists (select 1 from public.profiles where id = me and is_blocked) then raise exception 'Llogaria jote është bllokuar'; end if;
  if char_length(clean) < 2 or char_length(clean) > 500 then raise exception 'Përgjigjja duhet të ketë 2 deri në 500 shenja'; end if;
  if exists (select 1 from public.claims where item_id = it.id and status = 'accepted') then
    raise exception 'Gjetësi e ka konfirmuar tashmë pronarin';
  end if;
  select count(*) into tries from public.claims where item_id = it.id and claimant_id = me and status = 'rejected';
  if tries >= 3 then raise exception 'Nuk ke më prova për këtë send'; end if;
  if exists (select 1 from public.claims where item_id = it.id and claimant_id = me and status = 'pending') then
    raise exception 'Përgjigjja jote pret ende gjetësin';
  end if;

  insert into public.claims (item_id, conversation_id, claimant_id, answer)
  values (it.id, conv, me, clean)
  returning id into new_id;
  return new_id;
end;
$$;

-- ---------- Decide (the finder, i.e. the owner of the found post) ----------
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
    raise exception 'Vetëm gjetësi vendos' using errcode = '42501';
  end if;
  if cl.status <> 'pending' then raise exception 'Kërkesa është vendosur tashmë'; end if;

  update public.claims set status = case when accept then 'accepted' else 'rejected' end, decided_at = now() where id = claim;
  if accept then
    -- the item has its owner: other open answers for it are closed
    update public.claims set status = 'rejected', decided_at = now()
     where item_id = cl.item_id and status = 'pending' and id <> claim;
  end if;
end;
$$;

-- ---------- Take back an open answer (the claimant) ----------
create or replace function public.withdraw_claim(claim bigint)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.claims set status = 'withdrawn', decided_at = now()
   where id = claim and claimant_id = (select auth.uid()) and status = 'pending';
  if not found then raise exception 'Kërkesa nuk mund të tërhiqet'; end if;
end;
$$;

revoke all on function public.submit_claim(bigint, text) from public, anon;
revoke all on function public.decide_claim(bigint, boolean) from public, anon;
revoke all on function public.withdraw_claim(bigint) from public, anon;
grant execute on function public.submit_claim(bigint, text) to authenticated;
grant execute on function public.decide_claim(bigint, boolean) to authenticated;
grant execute on function public.withdraw_claim(bigint) to authenticated;

-- live updates in the open chat
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'claims') then
    alter publication supabase_realtime add table public.claims;
  end if;
end $$;
