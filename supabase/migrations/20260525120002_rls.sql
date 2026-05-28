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
