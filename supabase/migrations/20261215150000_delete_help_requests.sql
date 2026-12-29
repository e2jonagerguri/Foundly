-- 16 Delete help requests
-- A person can delete their own help request once it is finished (answered or closed).
-- Open requests stay, so the team can still answer them; admins can delete any request as before.

drop policy if exists "users delete own finished help requests" on public.support_requests;
create policy "users delete own finished help requests" on public.support_requests
  for delete to authenticated
  using ((select auth.uid()) = user_id and status in ('answered', 'closed'));
