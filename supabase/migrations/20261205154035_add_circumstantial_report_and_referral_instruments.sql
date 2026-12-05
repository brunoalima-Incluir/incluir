create table if not exists public.circumstantial_reports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status text not null default 'em_elaboracao',
  reporting_period text,
  context_and_participation text,
  learning_and_development text,
  strengths_and_interests text,
  barriers_and_supports text,
  strategies_and_results text,
  family_and_school_participation text,
  conclusions_and_recommendations text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists circumstantial_reports_student_created_idx on public.circumstantial_reports(student_id, created_at desc);
alter table public.circumstantial_reports enable row level security;
drop policy if exists circumstantial_reports_select_owner on public.circumstantial_reports;
create policy circumstantial_reports_select_owner on public.circumstantial_reports for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists circumstantial_reports_insert_owner on public.circumstantial_reports;
create policy circumstantial_reports_insert_owner on public.circumstantial_reports for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists circumstantial_reports_update_owner on public.circumstantial_reports;
create policy circumstantial_reports_update_owner on public.circumstantial_reports for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists circumstantial_reports_delete_owner on public.circumstantial_reports;
create policy circumstantial_reports_delete_owner on public.circumstantial_reports for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.circumstantial_reports to authenticated;
create table if not exists public.referral_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status text not null default 'em_elaboracao',
  referral_date date,
  destination text,
  purpose text,
  pedagogical_context text,
  relevant_observations text,
  actions_already_taken text,
  requested_providences text,
  family_awareness text,
  follow_up_and_return text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists referral_records_student_created_idx on public.referral_records(student_id, created_at desc);
alter table public.referral_records enable row level security;
drop policy if exists referral_records_select_owner on public.referral_records;
create policy referral_records_select_owner on public.referral_records for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists referral_records_insert_owner on public.referral_records;
create policy referral_records_insert_owner on public.referral_records for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists referral_records_update_owner on public.referral_records;
create policy referral_records_update_owner on public.referral_records for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists referral_records_delete_owner on public.referral_records;
create policy referral_records_delete_owner on public.referral_records for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.referral_records to authenticated;
