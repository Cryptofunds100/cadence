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
