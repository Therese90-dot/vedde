-- Tippekampen MVP schema for Supabase
-- Run this in the Supabase SQL editor after enabling Authentication.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  match_number integer unique,
  home_team text not null,
  away_team text not null,
  home_score integer check (home_score >= 0),
  away_score integer check (away_score >= 0),
  kickoff_time timestamptz not null,
  group_name text,
  venue text,
  city text,
  stage text not null default 'Gruppespill',
  status text not null default 'upcoming' check (status in ('upcoming', 'live', 'finished')),
  created_at timestamptz not null default now()
);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'matches' and column_name = 'kickoff_at'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'matches' and column_name = 'kickoff_time'
  ) then
    alter table public.matches rename column kickoff_at to kickoff_time;
  end if;
end $$;

alter table public.matches add column if not exists match_number integer;
alter table public.matches add column if not exists home_score integer check (home_score >= 0);
alter table public.matches add column if not exists away_score integer check (away_score >= 0);
alter table public.matches add column if not exists kickoff_time timestamptz;
alter table public.matches add column if not exists group_name text;
alter table public.matches add column if not exists venue text;
alter table public.matches add column if not exists city text;
alter table public.matches add column if not exists stage text not null default 'Gruppespill';
alter table public.matches add column if not exists status text not null default 'upcoming';
create unique index if not exists matches_match_number_key on public.matches (match_number);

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

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);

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
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.calculate_prediction_points(
  predicted_home integer,
  predicted_away integer,
  actual_home integer,
  actual_away integer
)
returns integer
language sql
immutable
as $$
  select case
    when predicted_home = actual_home and predicted_away = actual_away then 3
    when predicted_home - predicted_away = actual_home - actual_away then 2
    when sign(predicted_home - predicted_away) = sign(actual_home - actual_away) then 1
    else 0
  end;
$$;

create or replace function public.update_points_for_finished_match()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'finished' and new.home_score is not null and new.away_score is not null then
    update public.predictions
    set
      points = public.calculate_prediction_points(home_score, away_score, new.home_score, new.away_score),
      updated_at = now()
    where match_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_match_finished_update_points on public.matches;
create trigger on_match_finished_update_points
  after update of status, home_score, away_score on public.matches
  for each row execute procedure public.update_points_for_finished_match();

create or replace function public.add_group_owner_as_member()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (group_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_group_created_add_owner on public.groups;
create trigger on_group_created_add_owner
  after insert on public.groups
  for each row execute procedure public.add_group_owner_as_member();

create or replace function public.get_group_leaderboard(target_group_id uuid)
returns table (
  user_id uuid,
  display_name text,
  points bigint,
  exact_hits bigint
)
language sql
security definer set search_path = public
as $$
  select
    profiles.id as user_id,
    profiles.display_name,
    coalesce(sum(predictions.points), 0)::bigint as points,
    count(*) filter (where predictions.points = 3)::bigint as exact_hits
  from public.group_members
  join public.profiles on profiles.id = group_members.user_id
  left join public.predictions on predictions.user_id = profiles.id
  where group_members.group_id = target_group_id
    and exists (
      select 1
      from public.group_members requester
      where requester.group_id = target_group_id
        and requester.user_id = auth.uid()
    )
  group by profiles.id, profiles.display_name
  order by points desc, exact_hits desc, profiles.display_name asc;
$$;

alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.predictions enable row level security;
alter table public.favorite_teams enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;

create policy "Profiles are readable by signed in users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Matches are readable by signed in users"
  on public.matches for select
  to authenticated
  using (true);

create policy "Users can read their own predictions"
  on public.predictions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own predictions before kickoff"
  on public.predictions for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.matches
      where matches.id = match_id
      and matches.kickoff_time > now()
    )
  );

create policy "Users can update their own predictions before kickoff"
  on public.predictions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.matches
      where matches.id = match_id
      and matches.kickoff_time > now()
    )
  );

create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can read their own favorite teams"
  on public.favorite_teams for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own favorite teams"
  on public.favorite_teams for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can delete their own favorite teams"
  on public.favorite_teams for delete
  to authenticated
  using (auth.uid() = user_id);

create policy "Authenticated users can find groups by invite code"
  on public.groups for select
  to authenticated
  using (true);

create policy "Users can create groups"
  on public.groups for insert
  to authenticated
  with check (auth.uid() = owner_id);

create policy "Users can read their own memberships"
  on public.group_members for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can join groups as themselves"
  on public.group_members for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Import the real World Cup 2026 schedule with:
--   npm run seed:matches
-- Then paste supabase/seed-worldcup-2026-matches.sql into the Supabase SQL editor.
