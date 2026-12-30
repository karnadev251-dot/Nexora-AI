create table public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  completed_at timestamptz not null default now(),
  unique (user_id, topic_id)
);
alter table public.learning_progress enable row level security;
create policy "own progress" on public.learning_progress for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.learning_progress from anon, authenticated;
grant select, delete on public.learning_progress to authenticated;
grant insert (topic_id) on public.learning_progress to authenticated;
