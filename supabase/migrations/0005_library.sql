create table public.uploaded_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 150),
  folder text not null default 'General' check (char_length(folder) between 1 and 40),
  path text not null unique,
  status text not null default 'uploaded' check (status in ('uploaded','ready','no_text')),
  created_at timestamptz not null default now()
);
create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.uploaded_documents(id) on delete cascade,
  page int not null check (page > 0),
  position int not null,
  content text not null check (char_length(content) <= 2000),
  created_at timestamptz not null default now(),
  unique (document_id, position)
);
create index uploaded_documents_user_idx on public.uploaded_documents (user_id, created_at desc);

alter table public.uploaded_documents enable row level security;
alter table public.document_chunks enable row level security;
create policy "own documents" on public.uploaded_documents for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and path like auth.uid()::text || '/%');
create policy "own chunks" on public.document_chunks for all to authenticated
  using (exists (select 1 from public.uploaded_documents d where d.id = document_id and d.user_id = auth.uid()))
  with check (exists (select 1 from public.uploaded_documents d where d.id = document_id and d.user_id = auth.uid()));
revoke all on public.uploaded_documents, public.document_chunks from anon, authenticated;
grant select, delete on public.uploaded_documents to authenticated;
grant insert (title, folder, path) on public.uploaded_documents to authenticated;
grant update (status) on public.uploaded_documents to authenticated;
grant select, insert, delete on public.document_chunks to authenticated;

create function public.limit_documents() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.uploaded_documents where user_id = new.user_id) >= 20 then
    raise exception 'document limit reached';
  end if;
  return new;
end $$;
create trigger documents_limit before insert on public.uploaded_documents
  for each row execute function public.limit_documents();

-- Private bucket, PDF only, 10 MB each. Each user sees only their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760, array['application/pdf']);
create policy "own files read" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files add" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
