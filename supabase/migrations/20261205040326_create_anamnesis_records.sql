create table public.anamnesis_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id uuid not null unique references public.students(id) on delete cascade,
  status text not null default 'em_preenchimento'
    check (status in ('em_preenchimento', 'concluida')),
  interview_date date,
  participants text,
  family_context text,
  development_history text,
  health_information text,
  communication_interaction text,
  autonomy_daily_living text,
  interests_preferences text,
  school_history text,
  family_expectations text,
  other_information text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.anamnesis_records enable row level security;

create policy anamnesis_records_select_own
on public.anamnesis_records for select to authenticated
using (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s
    where s.id = anamnesis_records.student_id and s.owner_id = (select auth.uid()))
);

create policy anamnesis_records_insert_own
on public.anamnesis_records for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s
    where s.id = anamnesis_records.student_id and s.owner_id = (select auth.uid()))
);

create policy anamnesis_records_update_own
on public.anamnesis_records for update to authenticated
using (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s
    where s.id = anamnesis_records.student_id and s.owner_id = (select auth.uid()))
)
with check (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s
    where s.id = anamnesis_records.student_id and s.owner_id = (select auth.uid()))
);

create policy anamnesis_records_delete_own
on public.anamnesis_records for delete to authenticated
using (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s
    where s.id = anamnesis_records.student_id and s.owner_id = (select auth.uid()))
);

grant select, insert, update, delete on public.anamnesis_records to authenticated;