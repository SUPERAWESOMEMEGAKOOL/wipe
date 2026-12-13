-- Wipe: save a drill run and the drill's new level together.
-- Run this once in Supabase → SQL Editor, after 0001_init.sql.
--
-- Before this, the app saved the run and then the level in two requests, so the run could be
-- saved while the level was not. This function does both in one transaction: both are saved,
-- or neither is.
--
-- It runs with the caller's rights (security invoker), so the Row Level Security rules of
-- 0001_init.sql still apply: a user can only save their own runs and levels.

create function public.record_drill_run(run jsonb, state jsonb) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  outcome text := 'saved';
begin
  if auth.uid() is null then
    raise exception 'You are signed out. Log in again.' using errcode = '28000';
  end if;
  if run->>'drill_id' is distinct from state->>'drill_id' then
    raise exception 'The run and the level are for different drills.' using errcode = '22023';
  end if;

  -- The app gives each run its id. If the run is already there (a retry after an answer that never
  -- arrived), keep it and still save the level.
  begin
    insert into public.drill_runs (
      id, session_id, drill_id, mode, level_start, level_end, score, accuracy, median_rt_ms,
      at_standard_settings, ended_early, trials, started_at, duration_ms
    ) values (
      (run->>'id')::uuid, (run->>'session_id')::uuid, run->>'drill_id', run->>'mode',
      (run->>'level_start')::int, (run->>'level_end')::int, (run->>'score')::numeric,
      (run->>'accuracy')::numeric, (run->>'median_rt_ms')::numeric,
      (run->>'at_standard_settings')::boolean, (run->>'ended_early')::boolean,
      run->'trials', (run->>'started_at')::timestamptz, (run->>'duration_ms')::int
    );
  exception when unique_violation then
    outcome := 'already-saved';
  end;

  insert into public.skill_states (user_id, drill_id, current_level, personal_best, last_played_at)
  values (
    auth.uid(), state->>'drill_id', (state->>'current_level')::int,
    coalesce(state->'personal_best', '{}'::jsonb), (state->>'last_played_at')::timestamptz
  )
  on conflict (user_id, drill_id) do update set
    current_level = excluded.current_level,
    personal_best = excluded.personal_best,
    last_played_at = excluded.last_played_at;

  return outcome;
end;
$$;

revoke execute on function public.record_drill_run(jsonb, jsonb) from public, anon;
grant execute on function public.record_drill_run(jsonb, jsonb) to authenticated;
