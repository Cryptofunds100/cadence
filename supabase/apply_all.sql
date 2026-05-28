-- Habit Tracker — core schema
-- All user data is scoped by auth.uid() via RLS (see 0002_rls.sql).

-- profiles -------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  identity_statement text default 'Someone who shows up daily for the work that matters.',
  reminder_time time default '20:00',
  reminder_enabled boolean default true,
  reminder_tone text default 'direct' check (reminder_tone in ('gentle','direct','cheeky')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- habits ---------------------------------------------------------------------
create table if not exists habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null check (category in ('learning','work')),
  cue text,
  routine text,
  reward text,
  created_at timestamptz default now(),
  archived_at timestamptz
);
create index if not exists habits_active_user_idx on habits(user_id) where archived_at is null;

-- daily_logs (one row per habit per date) ------------------------------------
create table if not exists daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references habits(id) on delete cascade,
  date date not null,
  completed boolean default false,
  forgiven boolean default false,
  reflection text,
  completed_at timestamptz,
  unique (habit_id, date)
);
create index if not exists daily_logs_user_date_idx on daily_logs(user_id, date);

-- mood_logs (one row per date per user) --------------------------------------
create table if not exists mood_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  mood int not null check (mood between 1 and 5),
  unique (user_id, date)
);

-- weekly_reviews -------------------------------------------------------------
create table if not exists weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_of date not null,
  content text not null,
  source text default 'ai' check (source in ('ai','local')),
  generated_at timestamptz default now(),
  unique (user_id, week_of)
);

-- forgiveness_tokens (one row per month per user) ----------------------------
create table if not exists forgiveness_tokens (
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null, -- 'YYYY-MM'
  used int not null default 0 check (used between 0 and 2),
  primary key (user_id, month)
);

-- push_tokens (cross-device push, later) -------------------------------------
create table if not exists push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null,
  platform text not null check (platform in ('ios','android')),
  created_at timestamptz default now(),
  unique (user_id, token)
);
-- Row Level Security: every user can only read/write their own rows.

alter table profiles            enable row level security;
alter table habits              enable row level security;
alter table daily_logs          enable row level security;
alter table mood_logs           enable row level security;
alter table weekly_reviews      enable row level security;
alter table forgiveness_tokens  enable row level security;
alter table push_tokens         enable row level security;

-- profiles: row id IS the user id
create policy "profiles_select_own" on profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on profiles for delete using (auth.uid() = id);

-- helper macro applied per table below: own-row CRUD via user_id
create policy "habits_select_own" on habits for select using (auth.uid() = user_id);
create policy "habits_insert_own" on habits for insert with check (auth.uid() = user_id);
create policy "habits_update_own" on habits for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "habits_delete_own" on habits for delete using (auth.uid() = user_id);

create policy "daily_logs_select_own" on daily_logs for select using (auth.uid() = user_id);
create policy "daily_logs_insert_own" on daily_logs for insert with check (auth.uid() = user_id);
create policy "daily_logs_update_own" on daily_logs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "daily_logs_delete_own" on daily_logs for delete using (auth.uid() = user_id);

create policy "mood_logs_select_own" on mood_logs for select using (auth.uid() = user_id);
create policy "mood_logs_insert_own" on mood_logs for insert with check (auth.uid() = user_id);
create policy "mood_logs_update_own" on mood_logs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "mood_logs_delete_own" on mood_logs for delete using (auth.uid() = user_id);

create policy "weekly_reviews_select_own" on weekly_reviews for select using (auth.uid() = user_id);
create policy "weekly_reviews_insert_own" on weekly_reviews for insert with check (auth.uid() = user_id);
create policy "weekly_reviews_update_own" on weekly_reviews for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "weekly_reviews_delete_own" on weekly_reviews for delete using (auth.uid() = user_id);

create policy "forgiveness_select_own" on forgiveness_tokens for select using (auth.uid() = user_id);
create policy "forgiveness_insert_own" on forgiveness_tokens for insert with check (auth.uid() = user_id);
create policy "forgiveness_update_own" on forgiveness_tokens for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "forgiveness_delete_own" on forgiveness_tokens for delete using (auth.uid() = user_id);

create policy "push_tokens_select_own" on push_tokens for select using (auth.uid() = user_id);
create policy "push_tokens_insert_own" on push_tokens for insert with check (auth.uid() = user_id);
create policy "push_tokens_update_own" on push_tokens for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "push_tokens_delete_own" on push_tokens for delete using (auth.uid() = user_id);
-- Auto-create a profiles row when a new auth user signs up.
-- Pulls display_name / avatar_url from OAuth metadata when present.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
-- Public "avatars" bucket. Each user can only write under their own folder:
--   avatars/{auth.uid}/avatar.jpg
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects
  for update using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects
  for delete using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
