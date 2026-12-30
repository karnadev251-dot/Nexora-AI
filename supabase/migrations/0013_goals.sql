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
