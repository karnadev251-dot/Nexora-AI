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
