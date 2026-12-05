-- Expansão dos módulos pedagógicos e de acompanhamento do INCLUir
alter table public.schools add column if not exists phone text, add column if not exists email text, add column if not exists logo_path text;
-- As alterações foram aplicadas e verificadas no projeto Supabase vinculado.

alter table public.case_studies
  add column if not exists strengths text,
  add column if not exists learning_and_participation text,
  add column if not exists communication_and_interaction text,
  add column if not exists accessibility_barriers text,
  add column if not exists curricular_barriers text,
  add column if not exists environmental_barriers text,
  add column if not exists supports_and_resources text,
  add column if not exists family_and_student_voice text,
  add column if not exists strategies_already_tried text,
  add column if not exists monitoring_plan text;

alter table public.paee_records
  add column if not exists academic_skills text,
  add column if not exists social_affective_skills text,
  add column if not exists daily_living_organization text,
  add column if not exists communication_participation text,
  add column if not exists learning_objectives text,
  add column if not exists service_frequency text,
  add column if not exists monitoring_evidence text;

alter table public.pei_records
  add column if not exists responsible_teacher text,
  add column if not exists student_strengths text,
  add column if not exists learning_objectives text,
  add column if not exists curriculum_access text,
  add column if not exists teaching_strategies text,
  add column if not exists accessibility_resources text,
  add column if not exists assessment_strategies text,
  add column if not exists review_date date,
  add column if not exists family_participation text;

create table if not exists public.aee_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  session_date date not null default current_date,
  start_time time,
  end_time time,
  attendance_status text not null default 'presente' check (attendance_status in ('presente','ausente_justificado','ausente_nao_justificado','reposto')),
  focus_area text,
  objectives text,
  strategies text,
  resources_used text,
  observations text,
  next_steps text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.observation_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  class_id uuid references public.classes(id) on delete set null,
  observed_at date not null default current_date,
  context text,
  observed_situation text not null,
  identified_barriers text,
  student_strengths text,
  participation_and_learning text,
  possible_supports text,
  shared_with_teacher boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.resource_library (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'atividade',
  target_area text,
  description text,
  materials text,
  instructions text,
  accessibility_adaptations text,
  tags text,
  is_public_to_owner boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  appointment_date date not null,
  start_time time,
  end_time time,
  activity_type text not null,
  location text,
  participants text,
  notes text,
  status text not null default 'planejado' check (status in ('planejado','realizado','cancelado')),
  created_at timestamptz not null default now()
);

create index if not exists aee_sessions_owner_date_idx on public.aee_sessions(owner_id, session_date desc);
create index if not exists observation_records_owner_date_idx on public.observation_records(owner_id, observed_at desc);
create index if not exists resource_library_owner_category_idx on public.resource_library(owner_id, category);
create index if not exists appointments_owner_date_idx on public.appointments(owner_id, appointment_date);

alter table public.aee_sessions enable row level security;
alter table public.observation_records enable row level security;
alter table public.resource_library enable row level security;
alter table public.appointments enable row level security;

drop policy if exists aee_sessions_owner_select on public.aee_sessions;
create policy aee_sessions_owner_select on public.aee_sessions for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists aee_sessions_owner_insert on public.aee_sessions;
create policy aee_sessions_owner_insert on public.aee_sessions for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists aee_sessions_owner_update on public.aee_sessions;
create policy aee_sessions_owner_update on public.aee_sessions for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists aee_sessions_owner_delete on public.aee_sessions;
create policy aee_sessions_owner_delete on public.aee_sessions for delete to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists observation_records_owner_select on public.observation_records;
create policy observation_records_owner_select on public.observation_records for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists observation_records_owner_insert on public.observation_records;
create policy observation_records_owner_insert on public.observation_records for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists observation_records_owner_update on public.observation_records;
create policy observation_records_owner_update on public.observation_records for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists observation_records_owner_delete on public.observation_records;
create policy observation_records_owner_delete on public.observation_records for delete to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists resource_library_owner_select on public.resource_library;
create policy resource_library_owner_select on public.resource_library for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists resource_library_owner_insert on public.resource_library;
create policy resource_library_owner_insert on public.resource_library for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists resource_library_owner_update on public.resource_library;
create policy resource_library_owner_update on public.resource_library for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists resource_library_owner_delete on public.resource_library;
create policy resource_library_owner_delete on public.resource_library for delete to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists appointments_owner_select on public.appointments;
create policy appointments_owner_select on public.appointments for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists appointments_owner_insert on public.appointments;
create policy appointments_owner_insert on public.appointments for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists appointments_owner_update on public.appointments;
create policy appointments_owner_update on public.appointments for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists appointments_owner_delete on public.appointments;
create policy appointments_owner_delete on public.appointments for delete to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.aee_sessions, public.observation_records, public.resource_library, public.appointments to authenticated;
