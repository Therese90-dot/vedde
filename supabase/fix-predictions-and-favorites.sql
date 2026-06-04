-- Tippekampen: fix predictions save flow + add favorite teams
-- Run this in Supabase SQL Editor.

create extension if not exists pgcrypto;

alter table public.matches add column if not exists kickoff_time timestamptz;
create unique index if not exists matches_match_number_key on public.matches (match_number);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.profiles (id, display_name)
select id, coalesce(raw_user_meta_data->>'display_name', split_part(email, '@', 1), 'Spiller')
from auth.users
on conflict (id) do nothing;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1), 'Spiller'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  home_score integer not null check (home_score >= 0),
  away_score integer not null check (away_score >= 0),
  points integer check (points between 0 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, match_id)
);

create unique index if not exists predictions_user_match_key
  on public.predictions (user_id, match_id);

create table if not exists public.favorite_teams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  team_name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, team_name)
);

create unique index if not exists favorite_teams_user_team_key
  on public.favorite_teams (user_id, team_name);

alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.predictions enable row level security;
alter table public.favorite_teams enable row level security;

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can read their own predictions" on public.predictions;
create policy "Users can read their own predictions"
  on public.predictions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own predictions before kickoff" on public.predictions;
create policy "Users can insert their own predictions before kickoff"
  on public.predictions for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.matches
      where matches.id = match_id
        and matches.kickoff_time > now()
    )
  );

drop policy if exists "Users can update their own predictions before kickoff" on public.predictions;
create policy "Users can update their own predictions before kickoff"
  on public.predictions for update
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.matches
      where matches.id = match_id
        and matches.kickoff_time > now()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.matches
      where matches.id = match_id
        and matches.kickoff_time > now()
    )
  );

drop policy if exists "Users can delete their own predictions before kickoff" on public.predictions;
create policy "Users can delete their own predictions before kickoff"
  on public.predictions for delete
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.matches
      where matches.id = match_id
        and matches.kickoff_time > now()
    )
  );

drop policy if exists "Users can read their own favorite teams" on public.favorite_teams;
create policy "Users can read their own favorite teams"
  on public.favorite_teams for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own favorite teams" on public.favorite_teams;
create policy "Users can insert their own favorite teams"
  on public.favorite_teams for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own favorite teams" on public.favorite_teams;
create policy "Users can delete their own favorite teams"
  on public.favorite_teams for delete
  to authenticated
  using (auth.uid() = user_id);
