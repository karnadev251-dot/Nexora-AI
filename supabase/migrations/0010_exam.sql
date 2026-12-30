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
