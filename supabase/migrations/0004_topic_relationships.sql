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
