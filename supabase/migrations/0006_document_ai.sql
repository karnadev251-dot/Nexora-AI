create extension if not exists vector with schema extensions;
alter table public.document_chunks add column embedding extensions.vector(1536);
grant update (embedding) on public.document_chunks to authenticated;

create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('ask','summary','notes','quiz')),
  created_at timestamptz not null default now()
);
create index ai_usage_user_idx on public.ai_usage (user_id, created_at);
alter table public.ai_usage enable row level security;
create policy "read own usage" on public.ai_usage for select to authenticated using (auth.uid() = user_id);
create policy "add own usage" on public.ai_usage for insert to authenticated with check (auth.uid() = user_id);
revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;
grant insert (kind) on public.ai_usage to authenticated;

-- Runs with the caller's rights, so row level security still applies.
create function public.match_chunks(doc uuid, query extensions.vector(1536), k int default 6)
returns table (page int, content text) language sql stable security invoker set search_path = public, extensions as $$
  select c.page, c.content from public.document_chunks c
  where c.document_id = doc and c.embedding is not null
  order by c.embedding <=> query limit least(k, 10);
$$;
