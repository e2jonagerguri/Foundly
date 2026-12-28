-- 15 Post limits
-- 1) Documents may now have photos (the app makes people cover the name and numbers first).
-- 2) Clear, roomier text limits for posts. The app shows the same limits with a counter.
--    Title 2–150, description up to 3000, verification question up to 300, place up to 300.

alter table public.items drop constraint if exists items_no_document_photos;

alter table public.items drop constraint if exists items_title_check;
alter table public.items drop constraint if exists items_title_len;
alter table public.items add constraint items_title_len check (char_length(btrim(title)) between 2 and 150) not valid;

alter table public.items drop constraint if exists items_description_len;
alter table public.items add constraint items_description_len check (char_length(description) <= 3000) not valid;

alter table public.items drop constraint if exists items_question_len;
alter table public.items add constraint items_question_len check (verification_question is null or char_length(verification_question) <= 300) not valid;

alter table public.items drop constraint if exists items_location_len;
alter table public.items add constraint items_location_len check (location_text is null or char_length(location_text) <= 300) not valid;
