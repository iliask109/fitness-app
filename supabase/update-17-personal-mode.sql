-- FitLogix update 17: personal mode. The site is for its owner only, who trains with a regular account.
-- Removes every admin, so the owner's account opens the training app (workouts, nutrition, progress)
-- instead of the admin area. Nobody's data is deleted.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- To get the admin area back later:
--   insert into public.admins (user_id) select id from auth.users where email = 'YOUR-EMAIL';

delete from public.admins;
