create table if not exists public.document_imports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  student_document_id uuid not null references public.student_documents(id) on delete cascade,
  target_instrument text not null check (target_instrument in ('anamnese','estudo-de-caso','paee','pei','relatorio-circunstanciado','encaminhamento')),
  status text not null default 'analisando' check (status in ('analisando','aguardando_revisao','aplicado','falhou')),
  suggested_fields jsonb not null default '{"fields":[],"notes":[]}'::jsonb,
  source_pages jsonb not null default '[]'::jsonb,
  ai_provider text,
  ai_model text,
  consent_at timestamptz,
  applied_at timestamptz,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists document_imports_student_created_idx
  on public.document_imports (student_id, created_at desc);

alter table public.document_imports enable row level security;

create policy document_imports_select_own
on public.document_imports for select to authenticated
using (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s where s.id = document_imports.student_id and s.owner_id = (select auth.uid()))
);

create policy document_imports_insert_own
on public.document_imports for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s where s.id = document_imports.student_id and s.owner_id = (select auth.uid()))
  and exists (select 1 from public.student_documents d where d.id = document_imports.student_document_id and d.student_id = document_imports.student_id and d.owner_id = (select auth.uid()))
);

create policy document_imports_update_own
on public.document_imports for update to authenticated
using (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s where s.id = document_imports.student_id and s.owner_id = (select auth.uid()))
)
with check (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s where s.id = document_imports.student_id and s.owner_id = (select auth.uid()))
);

create policy document_imports_delete_own
on public.document_imports for delete to authenticated
using (
  owner_id = (select auth.uid())
  and exists (select 1 from public.students s where s.id = document_imports.student_id and s.owner_id = (select auth.uid()))
);

grant select, insert, update, delete on public.document_imports to authenticated;
