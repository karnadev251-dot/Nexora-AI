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
