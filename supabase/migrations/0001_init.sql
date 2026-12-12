-- Wipe v1 schema. Every table has Row Level Security: a user can only see and
-- change their own rows. Baseline/checkpoint results and drill runs can be
-- added and read, but never changed or deleted.

-- ───────────────────────── profiles ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  settings jsonb not null default '{"sessionLength":"normal"}'
);
alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Create a profile row for every new account.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── test_results ─────────────────────────
-- Baseline (Day One) and checkpoint results. Insert + select only.
create table public.test_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('baseline', 'checkpoint')),
  checkpoint_number int,
  drill_id text not null check (drill_id in ('chain', 'pattern', 'word-burst', 'snap', 'sprint')),
  raw_score numeric not null,
  details jsonb not null,
  taken_at timestamptz not null default now(),
  check ((kind = 'baseline') = (checkpoint_number is null))
);
create unique index test_results_one_baseline_per_drill
  on public.test_results (user_id, drill_id) where kind = 'baseline';
create unique index test_results_one_per_checkpoint
  on public.test_results (user_id, drill_id, checkpoint_number) where kind = 'checkpoint';
alter table public.test_results enable row level security;
create policy "test_results: read own" on public.test_results
  for select to authenticated using (user_id = auth.uid());
create policy "test_results: add own" on public.test_results
  for insert to authenticated with check (user_id = auth.uid());

-- ───────────────────────── sessions ─────────────────────────
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  planned_drills jsonb not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
alter table public.sessions enable row level security;
create policy "sessions: read own" on public.sessions
  for select to authenticated using (user_id = auth.uid());
create policy "sessions: add own" on public.sessions
  for insert to authenticated with check (user_id = auth.uid());
create policy "sessions: update own" on public.sessions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ───────────────────────── drill_runs ─────────────────────────
-- One row per drill played, with every trial. Insert + select only.
create table public.drill_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  session_id uuid references public.sessions on delete set null,
  drill_id text not null check (drill_id in ('chain', 'pattern', 'word-burst', 'snap', 'sprint')),
  mode text not null check (mode in ('training', 'standard')),
  level_start int not null,
  level_end int not null,
  score numeric not null,
  accuracy numeric,
  median_rt_ms numeric,
  at_standard_settings boolean not null,
  ended_early boolean not null,
  trials jsonb not null,
  started_at timestamptz not null,
  duration_ms int not null
);
create index drill_runs_user_drill_time on public.drill_runs (user_id, drill_id, started_at desc);
alter table public.drill_runs enable row level security;
create policy "drill_runs: read own" on public.drill_runs
  for select to authenticated using (user_id = auth.uid());
create policy "drill_runs: add own" on public.drill_runs
  for insert to authenticated with check (user_id = auth.uid());

-- ───────────────────────── skill_states ─────────────────────────
create table public.skill_states (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  drill_id text not null check (drill_id in ('chain', 'pattern', 'word-burst', 'snap', 'sprint')),
  current_level int not null,
  personal_best jsonb not null default '{}',
  last_played_at timestamptz,
  primary key (user_id, drill_id)
);
alter table public.skill_states enable row level security;
create policy "skill_states: read own" on public.skill_states
  for select to authenticated using (user_id = auth.uid());
create policy "skill_states: add own" on public.skill_states
  for insert to authenticated with check (user_id = auth.uid());
create policy "skill_states: update own" on public.skill_states
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ───────────────────────── access for the app ─────────────────────────
grant select, update on public.profiles to authenticated;
grant select, insert on public.test_results to authenticated;
grant select, insert, update on public.sessions to authenticated;
grant select, insert on public.drill_runs to authenticated;
grant select, insert, update on public.skill_states to authenticated;
