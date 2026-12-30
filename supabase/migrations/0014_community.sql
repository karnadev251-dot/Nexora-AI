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
