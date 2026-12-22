create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  username text unique,
  role text not null default 'student' check (role in ('student','administrator')),
  active boolean not null default true,
  must_change_password boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('student','administrator'))
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  file_type text,
  file_size bigint not null default 0,
  storage_path text,
  extracted_text text,
  extraction_warning text,
  status text not null default 'uploaded',
  created_at timestamptz not null default now()
);

alter table public.documents add column if not exists reviewed_at timestamptz;

create table if not exists public.document_chunks (id uuid primary key default gen_random_uuid(), document_id uuid not null references public.documents(id) on delete cascade, chunk_index integer not null, content text not null);
create table if not exists public.summaries (id uuid primary key default gen_random_uuid(), document_id uuid not null references public.documents(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, content jsonb not null, created_at timestamptz not null default now());
create table if not exists public.quizzes (id uuid primary key default gen_random_uuid(), document_id uuid references public.documents(id) on delete set null, user_id uuid not null references auth.users(id) on delete cascade, title text not null, settings jsonb not null default '{}', questions jsonb not null default '[]', created_at timestamptz not null default now());
create table if not exists public.quiz_attempts (id uuid primary key default gen_random_uuid(), quiz_id uuid not null references public.quizzes(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, answers jsonb not null, score integer not null, percentage integer not null, created_at timestamptz not null default now());
create table if not exists public.flashcards (id uuid primary key default gen_random_uuid(), document_id uuid references public.documents(id) on delete set null, user_id uuid not null references auth.users(id) on delete cascade, front text not null, back text not null, mastered boolean not null default false, created_at timestamptz not null default now());
create table if not exists public.chat_conversations (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, document_id uuid references public.documents(id) on delete set null, title text not null default 'New conversation', created_at timestamptz not null default now());
create table if not exists public.chat_messages (id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.chat_conversations(id) on delete cascade, role text not null check (role in ('user','assistant')), content text not null, created_at timestamptz not null default now());
create table if not exists public.study_plans (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, title text not null, exam_date date, created_at timestamptz not null default now());
create table if not exists public.study_tasks (id uuid primary key default gen_random_uuid(), plan_id uuid not null references public.study_plans(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, title text not null, due_date date, completed boolean not null default false, created_at timestamptz not null default now());
create table if not exists public.bookmarks (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, item_type text not null, item_id uuid, content jsonb not null default '{}', created_at timestamptz not null default now());
create table if not exists public.ai_usage_logs (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null, provider text, model text, task text, status text, error text, created_at timestamptz not null default now());
create table if not exists public.announcements (id uuid primary key default gen_random_uuid(), title text not null, body text not null, active boolean not null default true, created_at timestamptz not null default now());

alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.summaries enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.flashcards enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.study_plans enable row level security;
alter table public.study_tasks enable row level security;
alter table public.bookmarks enable row level security;

create or replace function public.is_admin() returns boolean language sql security definer stable as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'administrator');
$$;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert with check (id = auth.uid());
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "Own documents" on public.documents;
create policy "Own documents" on public.documents for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
drop policy if exists "Own summaries" on public.summaries;
create policy "Own summaries" on public.summaries for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
drop policy if exists "Own quizzes" on public.quizzes;
create policy "Own quizzes" on public.quizzes for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
drop policy if exists "Own attempts" on public.quiz_attempts;
create policy "Own attempts" on public.quiz_attempts for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
drop policy if exists "Own flashcards" on public.flashcards;
create policy "Own flashcards" on public.flashcards for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
drop policy if exists "Own conversations" on public.chat_conversations;
create policy "Own conversations" on public.chat_conversations for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
drop policy if exists "Own plans" on public.study_plans;
create policy "Own plans" on public.study_plans for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
drop policy if exists "Own tasks" on public.study_tasks;
create policy "Own tasks" on public.study_tasks for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
drop policy if exists "Own bookmarks" on public.bookmarks;
create policy "Own bookmarks" on public.bookmarks for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, username) values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.raw_user_meta_data->>'username',''));
  insert into public.user_roles(user_id, role) values (new.id,'student') on conflict (user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists course text not null default 'BSIT';
alter table public.profiles add column if not exists year_level text not null default '1st Year';
alter table public.profiles add column if not exists bio text not null default '';

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, username, course, year_level)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    coalesce(new.raw_user_meta_data->>'username',''),
    coalesce(new.raw_user_meta_data->>'course','BSIT'),
    coalesce(new.raw_user_meta_data->>'year_level','1st Year')
  );
  insert into public.user_roles(user_id, role) values (new.id,'student') on conflict (user_id) do nothing;
  return new;
end;
$$;

insert into storage.buckets (id, name, public)
values ('avatars','avatars',true)
on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public)
values ('documents','documents',false)
on conflict (id) do update set public = false;

drop policy if exists "Users upload their own avatar" on storage.objects;
create policy "Users upload their own avatar"
on storage.objects for insert
to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users update their own avatar" on storage.objects;
create policy "Users update their own avatar"
on storage.objects for update
to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users delete their own avatar" on storage.objects;
create policy "Users delete their own avatar"
on storage.objects for delete
to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Public avatars are readable" on storage.objects;
create policy "Public avatars are readable"
on storage.objects for select
to public
using (bucket_id = 'avatars');

drop policy if exists "Users upload their own documents" on storage.objects;
create policy "Users upload their own documents"
on storage.objects for insert
to authenticated
with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users read their own documents" on storage.objects;
create policy "Users read their own documents"
on storage.objects for select
to authenticated
using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users delete their own documents" on storage.objects;
create policy "Users delete their own documents"
on storage.objects for delete
to authenticated
using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

create or replace function public.resolve_login_email(lookup_username text)
returns text
language sql
security definer
set search_path = public
as $$
  select u.email
  from auth.users u
  join public.profiles p on p.id = u.id
  where lower(p.username) = lower(lookup_username)
  limit 1;
$$;
revoke all on function public.resolve_login_email(text) from public;
grant execute on function public.resolve_login_email(text) to anon, authenticated;
