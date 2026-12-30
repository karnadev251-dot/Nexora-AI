create table public.study_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  document_id uuid references public.uploaded_documents(id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  content text not null check (char_length(content) between 1 and 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index study_notes_user_idx on public.study_notes (user_id, updated_at desc);
alter table public.study_notes enable row level security;
create policy "own notes" on public.study_notes for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and (document_id is null or exists (
    select 1 from public.uploaded_documents d where d.id = document_id and d.user_id = auth.uid())));
revoke all on public.study_notes from anon, authenticated;
grant select, delete on public.study_notes to authenticated;
grant insert (title, content, document_id), update (title, content) on public.study_notes to authenticated;
create trigger study_notes_touch before update on public.study_notes
  for each row execute function public.touch_updated_at();
