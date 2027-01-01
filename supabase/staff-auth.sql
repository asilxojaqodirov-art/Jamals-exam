-- Run once, before this site is used again. It removes the staff passwords stored in `profiles`
-- and lets only signed-in staff read or change staff data.
-- First create each staff member in Supabase Auth (Authentication > Users) with a NEW password, then set their role:
--   update auth.users set raw_app_meta_data = raw_app_meta_data ||
--     '{"role":"Admin","full_name":"Rahbar (Admin)"}' where email = '...';
-- Roles: Admin, Proctor, Support, Teacher. A teacher's full_name must match the name in their groups.
--
-- shortcut: the student page still has no sign-in, so codes, code details and attempts stay publicly
-- readable; move the student steps to server functions before real exams run here again.
begin;

delete from public.profiles where username = 'SYS:STAFF';

create or replace function public.is_staff() returns boolean language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in ('Admin', 'Proctor', 'Support', 'Teacher')
$$;

-- Old policies would still allow access next to the new ones, so remove them all.
do $$
declare t text; p record;
begin
  foreach t in array array['profiles', 'exams', 'exam_codes', 'attempts', 'accommodations'] loop
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy staff_all on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- What the student page needs without signing in.
create policy student_read on public.exams for select to anon using (true);
create policy student_read on public.profiles for select to anon
  using (role = 'code_meta' or username in ('SYS:SETTINGS', 'SYS:BANK', 'SYS:TEACHER_GROUPS'));
create policy student_read on public.exam_codes for select to anon using (true);
create policy student_burn on public.exam_codes for update to anon using (not is_burned) with check (is_burned);
revoke update on public.exam_codes from anon;
grant update (is_burned) on public.exam_codes to anon;
create policy student_read on public.attempts for select to anon using (true);
create policy student_start on public.attempts for insert to anon with check (status = 'in_progress');
create policy student_save on public.attempts for update to anon using (submitted_at is null) with check (true);

commit;
