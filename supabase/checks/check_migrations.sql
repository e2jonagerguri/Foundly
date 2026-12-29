-- Check: which migrations have been run on this database?
-- Paste into the Supabase SQL Editor as a new query and press Run. It only reads; it changes nothing.
-- Every row should say ✅ (20 files). A ❌ means that file still needs to be run (in number order).

with p as (
  select n.nspname as schema, f.proname as name, f.prosrc as src
  from pg_proc f join pg_namespace n on n.oid = f.pronamespace
  where n.nspname in ('public', 'private')
),
c as (select conname from pg_constraint where conrelid = 'public.items'::regclass or conrelid = to_regclass('public.claims')),
checks(nr, query_name, file, ok) as (values
  ('00', 'Init (tables)',        '20261210000000_init.sql',              to_regclass('public.items') is not null and to_regclass('public.profiles') is not null),
  ('01', 'Chat',                 '20261213000000_chat.sql',              exists (select 1 from p where schema = 'public' and name = 'start_conversation')),
  ('02', 'Photos',               '20261215000000_photos.sql',            exists (select 1 from storage.buckets where id = 'item-photos')),
  ('03', 'Chat delivered',       '20261215020000_chat_delivered.sql',    exists (select 1 from p where schema = 'public' and name = 'mark_delivered')),
  ('04', 'Admin users',          '20261215030000_admin_users.sql',       exists (select 1 from p where schema = 'public' and name = 'admin_users')),
  ('05', 'Delete my account',    '20261215040000_delete_my_account.sql', exists (select 1 from p where schema = 'public' and name = 'delete_my_account')),
  ('06', 'Support',              '20261215050000_support.sql',           to_regclass('public.support_requests') is not null),
  ('07', 'Claims',               '20261215060000_claims.sql',            to_regclass('public.claims') is not null),
  ('08', 'Claims 3 answers',     '20261215070000_claim_steps.sql',       exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'claims' and column_name = 'answer_when')),
  ('09', 'Claims lost',          '20261215080000_claim_lost.sql',        exists (select 1 from p where schema = 'public' and name = 'submit_claim') and not exists (select 1 from p where schema = 'public' and name = 'submit_claim' and src like '%Vetëm për sende të gjetura%')),
  ('10', 'Claims inbox',         '20261215090000_claim_inbox.sql',       exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'claims' and column_name = 'wrong_parts')),
  ('11', 'My posts',             '20261215100000_my_posts.sql',          exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid where t.typname = 'item_status' and e.enumlabel = 'closed')),
  ('12', 'GDPR',                 '20261215110000_gdpr.sql',              exists (select 1 from p where schema = 'public' and name = 'export_my_data')),
  ('13', 'Security',             '20261215120000_security.sql',          exists (select 1 from p where schema = 'public' and name = 'my_profile') and exists (select 1 from p where schema = 'private' and name = 'is_blocked')),
  ('14', 'Fix photo upload',     '20261215130000_fix_photo_upload.sql',  exists (select 1 from p where schema = 'private' and name = 'my_photo_count') or exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'item photos: upload into own folder' and with_check not like '%my_photo_count%')),
  ('15', 'Post limits',          '20261215140000_post_limits.sql',       exists (select 1 from c where conname = 'items_title_len') and not exists (select 1 from c where conname = 'items_no_document_photos')),
  ('16', 'Delete help requests', '20261215150000_delete_help_requests.sql', exists (select 1 from pg_policies where tablename = 'support_requests' and policyname = 'users delete own finished help requests')),
  ('17', 'Report evidence',      '20261215160000_report_evidence.sql',   exists (select 1 from p where schema = 'public' and name = 'admin_report_chat') and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'reports' and column_name = 'share_chat')),
  ('18', 'Report a person',      '20261215170000_report_person.sql',     exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'reports' and column_name = 'reported_user_id')),
  ('19', 'Other choices',        '20261215180000_other_choices.sql',     to_regclass('public.other_choices') is not null),
  ('20', 'Photo upload simple',  '20261215190000_photo_upload_simple.sql', exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'item photos: upload into own folder' and with_check not like '%my_photo_count%'))
)
select nr, query_name, case when ok then '✅ done' else '❌ run this file' end as status, file
from checks order by nr;
