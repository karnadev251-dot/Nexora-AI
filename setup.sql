create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (char_length(full_name) <= 100),
  role text not null default 'student' check (role in ('student','teacher','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy "read own profile" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "update own profile" on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- Users may change their name, never their role.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(new.raw_user_meta_data->>'full_name', 100));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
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
create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  created_at timestamptz not null default now()
);
create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  created_at timestamptz not null default now()
);
create index chat_conversations_user_idx on public.chat_conversations (user_id, created_at desc);
create index chat_messages_conv_idx on public.chat_messages (conversation_id, created_at);
create index chat_messages_rate_idx on public.chat_messages (user_id, created_at);

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
create policy "read own chats" on public.chat_conversations for select to authenticated using (auth.uid() = user_id);
create policy "add own chats" on public.chat_conversations for insert to authenticated with check (auth.uid() = user_id);
create policy "read own messages" on public.chat_messages for select to authenticated using (auth.uid() = user_id);
create policy "add own messages" on public.chat_messages for insert to authenticated with check (
  auth.uid() = user_id and exists (select 1 from public.chat_conversations c where c.id = conversation_id and c.user_id = auth.uid())
);
-- No update or delete: this also keeps the hourly limit from being reset.
revoke all on public.chat_conversations, public.chat_messages from anon, authenticated;
grant select on public.chat_conversations, public.chat_messages to authenticated;
grant insert (title) on public.chat_conversations to authenticated;
grant insert (conversation_id, role, content) on public.chat_messages to authenticated;
create table public.topic_relationships (
  id uuid primary key default gen_random_uuid(),
  prerequisite_id uuid not null references public.topics(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (prerequisite_id, topic_id),
  check (prerequisite_id <> topic_id)
);
create index topic_relationships_topic_idx on public.topic_relationships (topic_id);
alter table public.topic_relationships enable row level security;
create policy "read relationships" on public.topic_relationships for select to authenticated using (true);
revoke all on public.topic_relationships from anon, authenticated;
grant select on public.topic_relationships to authenticated;

-- Sample links for the starter topics. A teacher should review them.
insert into public.topic_relationships (prerequisite_id, topic_id)
select a.id, b.id from (values
  ('Number System','Quadratic Equations'), ('Number System','Trigonometry'),
  ('Interference','Laser'), ('Parts of Speech','Tenses')
) as r(before, after)
join public.topics a on a.name = r.before
join public.topics b on b.name = r.after;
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
-- Runs with the caller's rights: only the caller's own documents can match.
create function public.match_library(query extensions.vector(1536), k int default 8)
returns table (document_id uuid, title text, page int, content text, similarity float)
language sql stable security invoker set search_path = public, extensions as $$
  select d.id, d.title, c.page, c.content, 1 - (c.embedding <=> query)
  from public.document_chunks c join public.uploaded_documents d on d.id = c.document_id
  where c.embedding is not null
  order by c.embedding <=> query limit least(k, 12);
$$;
create table public.tutor_preferences (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  mode text not null default 'Beginner' check (mode in ('Beginner','Advanced','Exam')),
  language text not null default 'English' check (language in ('English','Hindi','Hinglish')),
  exam text not null default 'School' check (exam in ('School','University','NDA','CDS','AFCAT','UPSC','SSC')),
  personalise boolean not null default false
);
alter table public.tutor_preferences enable row level security;
create policy "own preferences" on public.tutor_preferences for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.tutor_preferences from anon, authenticated;
grant select on public.tutor_preferences to authenticated;
grant insert (user_id, mode, language, exam, personalise), update (user_id, mode, language, exam, personalise) on public.tutor_preferences to authenticated;
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  difficulty text not null default 'Easy' check (difficulty in ('Easy','Medium','Hard')),
  exams text[] not null default '{School}',
  prompt text not null,
  options text[] not null check (cardinality(options) = 4),
  answer int not null check (answer between 0 and 3),
  explanation text not null,
  is_pyq boolean not null default false,
  source text,
  created_at timestamptz not null default now(),
  check (not is_pyq or source is not null) -- a past-paper question needs a source
);
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_ids uuid[] not null,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  late boolean not null default false,
  score int,
  results jsonb
);
create index questions_topic_idx on public.questions (topic_id);
create index quiz_attempts_user_idx on public.quiz_attempts (user_id, started_at desc);
alter table public.questions enable row level security;
alter table public.quiz_attempts enable row level security;
create policy "read questions" on public.questions for select to authenticated using (true);
create policy "read own attempts" on public.quiz_attempts for select to authenticated using (auth.uid() = user_id);
revoke all on public.questions, public.quiz_attempts from anon, authenticated;
-- answer and explanation are deliberately not readable.
grant select (id, topic_id, difficulty, exams, prompt, options, is_pyq, source) on public.questions to authenticated;
grant select on public.quiz_attempts to authenticated;

create function public.start_attempt(p_subject uuid, p_topic uuid, p_difficulty text, p_exam text, p_pyq boolean, p_count int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare ids uuid[]; new_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select array_agg(x.id) into ids from (
    select q.id from public.questions q join public.topics t on t.id = q.topic_id
    where (p_subject is null or t.subject_id = p_subject)
      and (p_topic is null or q.topic_id = p_topic)
      and (p_difficulty is null or q.difficulty = p_difficulty)
      and (p_exam is null or p_exam = any(q.exams))
      and (not coalesce(p_pyq, false) or q.is_pyq)
    order by random() limit least(greatest(coalesce(p_count, 10), 1), 30)
  ) x;
  if ids is null then return null; end if;
  insert into public.quiz_attempts (user_id, question_ids, expires_at)
  values (auth.uid(), ids, now() + make_interval(mins => cardinality(ids))) returning id into new_id;
  return new_id;
end $$;

create function public.submit_attempt(p_attempt uuid, p_answers jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.quiz_attempts; res jsonb; total int;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid() for update;
  if not found or a.submitted_at is not null then return; end if;
  select jsonb_agg(jsonb_build_object('prompt', q.prompt, 'options', q.options, 'answer', q.answer,
           'chosen', case when p_answers->>(q.id::text) ~ '^[0-3]$' then (p_answers->>(q.id::text))::int end,
           'explanation', q.explanation, 'topic', t.name) order by u.n),
         count(*) filter (where p_answers->>(q.id::text) = q.answer::text)
    into res, total
    from unnest(a.question_ids) with ordinality as u(qid, n)
    join public.questions q on q.id = u.qid
    join public.topics t on t.id = q.topic_id;
  update public.quiz_attempts set submitted_at = now(), late = now() > a.expires_at + interval '30 seconds', score = total, results = res
  where id = a.id;
end $$;
revoke execute on function public.start_attempt(uuid, uuid, text, text, boolean, int), public.submit_attempt(uuid, jsonb) from public, anon;
grant execute on function public.start_attempt(uuid, uuid, text, text, boolean, int), public.submit_attempt(uuid, jsonb) to authenticated;

-- Original practice questions, not past-paper questions.
insert into public.questions (topic_id, exams, prompt, options, answer, explanation)
select t.id, '{School,NDA}', v.prompt, v.options, v.answer, v.why from (values
  ('Number System','Which is the smallest prime number?', array['0','1','2','3'], 2, '2 has exactly two factors. 1 has only one.'),
  ('Quadratic Equations','What are the roots of x² − 5x + 6 = 0?', array['2 and 3','−2 and −3','1 and 6','−1 and −6'], 0, 'It factorises as (x − 2)(x − 3) = 0.'),
  ('Trigonometry','What is the value of sin 30°?', array['1','1/2','√3/2','0'], 1, 'sin 30° = 1/2.'),
  ('Laws of Motion','What net force gives a 2 kg body an acceleration of 3 m/s²?', array['1.5 N','5 N','6 N','9 N'], 2, 'F = ma = 2 × 3 = 6 N.'),
  ('Interference','For two sources in phase, constructive interference needs which path difference?', array['(n + ½)λ','nλ','λ/4','λ/3'], 1, 'Whole wavelengths keep the waves in phase.'),
  ('Laser','Which process produces laser light amplification?', array['Spontaneous emission','Absorption','Diffraction','Stimulated emission'], 3, 'LASER stands for light amplification by stimulated emission of radiation.'),
  ('Parts of Speech','In "She ran quickly", what is "quickly"?', array['Adverb','Adjective','Noun','Preposition'], 0, 'It describes how she ran.'),
  ('Tenses','Which tense is "She has finished her work"?', array['Simple past','Present perfect','Past perfect','Present continuous'], 1, 'has + past participle is present perfect.'),
  ('Vocabulary','What is the opposite of "scarce"?', array['Rare','Small','Abundant','Costly'], 2, 'Abundant means available in large amounts.')
) as v(topic, prompt, options, answer, why)
join public.topics t on t.name = v.topic;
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
create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  front text not null check (char_length(front) between 1 and 500),
  back text not null check (char_length(back) between 1 and 1000),
  box int not null default 0 check (box between 0 and 5),
  due_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create table public.card_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  card_id uuid not null references public.flashcards(id) on delete cascade,
  remembered boolean not null,
  created_at timestamptz not null default now()
);
create index flashcards_due_idx on public.flashcards (user_id, due_at);
create index card_reviews_user_idx on public.card_reviews (user_id, created_at desc);
alter table public.flashcards enable row level security;
alter table public.card_reviews enable row level security;
create policy "own cards" on public.flashcards for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "read own reviews" on public.card_reviews for select to authenticated using (auth.uid() = user_id);
create policy "add own reviews" on public.card_reviews for insert to authenticated with check (
  auth.uid() = user_id and exists (select 1 from public.flashcards f where f.id = card_id and f.user_id = auth.uid()));
revoke all on public.flashcards, public.card_reviews from anon, authenticated;
grant select, delete on public.flashcards to authenticated;
grant insert (topic_id, front, back), update (box, due_at) on public.flashcards to authenticated;
grant select on public.card_reviews to authenticated;
grant insert (card_id, remembered) on public.card_reviews to authenticated;
create table public.learning_goals (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  daily_minutes int not null default 30 check (daily_minutes between 10 and 240),
  weekly_days int not null default 5 check (weekly_days between 1 and 6) -- always leaves a rest day
);
alter table public.learning_goals enable row level security;
create policy "own goals" on public.learning_goals for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.learning_goals from anon, authenticated;
grant select on public.learning_goals to authenticated;
grant insert (user_id, daily_minutes, weekly_days), update (user_id, daily_minutes, weekly_days) on public.learning_goals to authenticated;
create table public.study_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 60),
  join_code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
create table public.group_members (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create table public.discussions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name text,
  body text not null check (char_length(body) between 1 and 2000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.discussion_reports (
  discussion_id uuid not null references public.discussions(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (discussion_id, user_id)
);
create index discussions_group_idx on public.discussions (group_id, created_at desc);

create function public.app_role() returns text language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = auth.uid() $$;
create function public.owns_group(g uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select public.app_role() = 'admin' or (public.app_role() = 'teacher' and exists (select 1 from public.study_groups where id = g and owner_id = auth.uid())) $$;
create function public.in_group(g uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select public.owns_group(g) or exists (select 1 from public.group_members where group_id = g and user_id = auth.uid()) $$;

alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.discussions enable row level security;
alter table public.discussion_reports enable row level security;
create policy "see groups" on public.study_groups for select to authenticated using (owner_id = auth.uid() or public.in_group(id));
create policy "staff create groups" on public.study_groups for insert to authenticated
  with check (owner_id = auth.uid() and public.app_role() in ('teacher','admin'));
create policy "see membership" on public.group_members for select to authenticated using (user_id = auth.uid() or public.owns_group(group_id));
create policy "leave or remove" on public.group_members for delete to authenticated using (user_id = auth.uid() or public.owns_group(group_id));
create policy "read posts" on public.discussions for select to authenticated
  using (public.in_group(group_id) and (not hidden or public.owns_group(group_id)));
create policy "write posts" on public.discussions for insert to authenticated with check (user_id = auth.uid() and public.in_group(group_id));
create policy "moderate posts" on public.discussions for update to authenticated using (public.owns_group(group_id)) with check (public.owns_group(group_id));
create policy "report posts" on public.discussion_reports for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.discussions d where d.id = discussion_id));

revoke all on public.study_groups, public.group_members, public.discussions, public.discussion_reports from anon, authenticated;
grant select on public.study_groups, public.group_members, public.discussions to authenticated;
grant insert (name) on public.study_groups to authenticated;
grant delete on public.group_members to authenticated;
grant insert (group_id, body), update (hidden) on public.discussions to authenticated;
grant insert (discussion_id) on public.discussion_reports to authenticated;

-- Show a first name only, set by the database so it cannot be faked.
create function public.stamp_author() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select split_part(coalesce(full_name, 'Student'), ' ', 1) into new.author_name from public.profiles where id = new.user_id;
  if (select count(*) from public.discussions where user_id = new.user_id and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'posting limit reached';
  end if;
  return new;
end $$;
create trigger discussions_author before insert on public.discussions for each row execute function public.stamp_author();
create function public.auto_hide() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.discussion_reports where discussion_id = new.discussion_id) = 3 then
    update public.discussions set hidden = true where id = new.discussion_id;
  end if;
  return new;
end $$;
create trigger reports_hide after insert on public.discussion_reports for each row execute function public.auto_hide();

create function public.join_group(code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  select id into g from public.study_groups where join_code = code;
  if g is not null and auth.uid() is not null then
    insert into public.group_members (group_id, user_id) values (g, auth.uid()) on conflict do nothing;
  end if;
  return g;
end $$;
create function public.group_progress(g uuid) returns table (name text, sessions bigint, minutes bigint, confidence numeric)
language sql stable security definer set search_path = '' as $$
  select p.full_name, count(s.id), coalesce(sum(s.minutes), 0), round(avg(s.confidence), 1)
  from public.group_members m join public.profiles p on p.id = m.user_id
  left join public.learning_sessions s on s.user_id = m.user_id and s.created_at > now() - interval '30 days'
  where m.group_id = g and public.owns_group(g)
  group by m.user_id, p.full_name
$$;
-- Join codes are only for the group's teacher.
revoke select on public.study_groups from authenticated;
grant select (id, owner_id, name, created_at) on public.study_groups to authenticated;
create function public.group_code(g uuid) returns text language sql stable security definer set search_path = '' as
$$ select join_code from public.study_groups where id = g and public.owns_group(g) $$;

-- Admin tools
create function public.admin_users() returns table (id uuid, name text, role text) language sql stable security definer set search_path = '' as
$$ select id, full_name, role from public.profiles where public.app_role() = 'admin' order by created_at desc limit 200 $$;
create function public.set_role(target uuid, new_role text) returns void language sql security definer set search_path = '' as
$$ update public.profiles set role = new_role where id = target and target <> auth.uid() and public.app_role() = 'admin' $$;
create function public.platform_stats() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when public.app_role() = 'admin' then jsonb_build_object(
    'users', (select count(*) from public.profiles), 'sessions', (select count(*) from public.learning_sessions),
    'tests', (select count(*) from public.quiz_attempts), 'documents', (select count(*) from public.uploaded_documents)) end
$$;
create policy "staff add subjects" on public.subjects for insert to authenticated with check (public.app_role() = 'admin');
create policy "staff add topics" on public.topics for insert to authenticated with check (public.app_role() in ('teacher','admin'));
create policy "staff add questions" on public.questions for insert to authenticated with check (public.app_role() in ('teacher','admin'));
grant insert (name) on public.subjects to authenticated;
grant insert (subject_id, name) on public.topics to authenticated;
grant insert (topic_id, difficulty, exams, prompt, options, answer, explanation, is_pyq, source) on public.questions to authenticated;

revoke execute on function public.join_group(text), public.group_progress(uuid), public.group_code(uuid), public.admin_users(), public.set_role(uuid, text), public.platform_stats() from public, anon;
grant execute on function public.join_group(text), public.group_progress(uuid), public.group_code(uuid), public.admin_users(), public.set_role(uuid, text), public.platform_stats() to authenticated;
