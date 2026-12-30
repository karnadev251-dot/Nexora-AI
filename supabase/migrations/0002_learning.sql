create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  created_at timestamptz not null default now()
);
create table public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  created_at timestamptz not null default now(),
  unique (subject_id, name)
);
create table public.learning_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete restrict,
  minutes int not null check (minutes between 1 and 600),
  confidence int not null check (confidence between 1 and 5),
  created_at timestamptz not null default now()
);
create index learning_sessions_user_idx on public.learning_sessions (user_id, created_at desc);
create index topics_subject_idx on public.topics (subject_id);

alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.learning_sessions enable row level security;
create policy "read subjects" on public.subjects for select to authenticated using (true);
create policy "read topics" on public.topics for select to authenticated using (true);
create policy "read own sessions" on public.learning_sessions for select to authenticated using (auth.uid() = user_id);
create policy "add own sessions" on public.learning_sessions for insert to authenticated with check (auth.uid() = user_id);
revoke all on public.subjects, public.topics, public.learning_sessions from anon, authenticated;
grant select on public.subjects, public.topics, public.learning_sessions to authenticated;
grant insert (topic_id, minutes, confidence) on public.learning_sessions to authenticated;

-- Starter catalogue. Edit or extend as needed.
insert into public.subjects (name) values ('Mathematics'), ('Physics'), ('English');
insert into public.topics (subject_id, name)
select s.id, t.name from (values
  ('Mathematics','Number System'), ('Mathematics','Quadratic Equations'), ('Mathematics','Trigonometry'),
  ('Physics','Laws of Motion'), ('Physics','Interference'), ('Physics','Laser'),
  ('English','Parts of Speech'), ('English','Tenses'), ('English','Vocabulary')
) as t(subject, name) join public.subjects s on s.name = t.subject;
