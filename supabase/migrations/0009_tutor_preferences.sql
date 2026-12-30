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
