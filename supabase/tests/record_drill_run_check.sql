-- Checks record_drill_run (migration 0002). Paste into Supabase → SQL Editor → Run.
-- It makes two fake users inside a transaction and then rolls everything back,
-- so nothing is saved. If something is wrong, you see an error starting "RECORD FAIL".
-- If everything works, the result is one row: "RECORD RUN OK".
begin;

do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  run1 uuid := gen_random_uuid();
  run2 uuid := gen_random_uuid();
  n int;
  outcome text;
  lvl int;
  run_json jsonb;
begin
  insert into auth.users (id, instance_id, aud, role, email)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'record-a@example.invalid'),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'record-b@example.invalid');

  run_json := jsonb_build_object(
    'id', run1, 'session_id', null, 'drill_id', 'sprint', 'mode', 'training', 'level_start', 3, 'level_end', 3,
    'score', 21, 'accuracy', 0.9, 'median_rt_ms', null, 'at_standard_settings', false, 'ended_early', false,
    'trials', '[]'::jsonb, 'started_at', '2026-06-10T12:00:00Z', 'duration_ms', 60000);

  -- Act as user A.
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);

  -- Saves the run and the level together.
  outcome := public.record_drill_run(run_json,
    jsonb_build_object('drill_id', 'sprint', 'current_level', 3, 'personal_best', '{"3": 21}'::jsonb, 'last_played_at', '2026-06-10T12:00:00Z'));
  if outcome <> 'saved' then raise exception 'RECORD FAIL: first save returned %', outcome; end if;
  select count(*) into n from public.drill_runs where id = run1 and user_id = a;
  if n <> 1 then raise exception 'RECORD FAIL: the run was not saved for user A'; end if;
  select current_level into lvl from public.skill_states where user_id = a and drill_id = 'sprint';
  if lvl is distinct from 3 then raise exception 'RECORD FAIL: the level was not saved (got %)', lvl; end if;

  -- A retry with the same run id keeps one run and still saves the level.
  outcome := public.record_drill_run(run_json,
    jsonb_build_object('drill_id', 'sprint', 'current_level', 4, 'personal_best', '{"3": 21}'::jsonb, 'last_played_at', '2026-06-10T12:00:00Z'));
  if outcome <> 'already-saved' then raise exception 'RECORD FAIL: retry returned %', outcome; end if;
  select count(*) into n from public.drill_runs where id = run1;
  if n <> 1 then raise exception 'RECORD FAIL: a retry saved the run twice'; end if;
  select current_level into lvl from public.skill_states where user_id = a and drill_id = 'sprint';
  if lvl is distinct from 4 then raise exception 'RECORD FAIL: the retry did not save the level (got %)', lvl; end if;

  -- If the level cannot be saved, the run is not saved either.
  begin
    perform public.record_drill_run(jsonb_set(run_json, '{id}', to_jsonb(run2)),
      jsonb_build_object('drill_id', 'sprint', 'current_level', null));
    raise exception 'RECORD FAIL: a level without a value was accepted';
  exception when not_null_violation then null;
  end;
  select count(*) into n from public.drill_runs where id = run2;
  if n <> 0 then raise exception 'RECORD FAIL: the run was saved although the level was not'; end if;

  -- The run and the level must be for the same drill.
  begin
    perform public.record_drill_run(jsonb_set(run_json, '{id}', to_jsonb(run2)),
      jsonb_build_object('drill_id', 'chain', 'current_level', 2));
    raise exception 'RECORD FAIL: a run and a level for different drills were accepted';
  exception when invalid_parameter_value then null;
  end;

  -- Act as user B: B cannot see A's run, and B's save only touches B's own rows.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.drill_runs;
  if n <> 0 then raise exception 'RECORD FAIL: user B can see user A''s runs'; end if;
  outcome := public.record_drill_run(jsonb_set(run_json, '{id}', to_jsonb(run2)),
    jsonb_build_object('drill_id', 'sprint', 'current_level', 1, 'last_played_at', '2026-06-10T12:00:00Z'));
  select count(*) into n from public.drill_runs where id = run2 and user_id = b;
  if n <> 1 then raise exception 'RECORD FAIL: user B''s run was not saved as B''s'; end if;

  -- Signed out: refused.
  perform set_config('request.jwt.claims', '', true);
  begin
    perform public.record_drill_run(run_json, jsonb_build_object('drill_id', 'sprint', 'current_level', 1));
    raise exception 'RECORD FAIL: a signed-out caller could save';
  exception when invalid_authorization_specification then null;
  end;

  -- Back to the admin role to check user A's level was not changed by B.
  perform set_config('role', 'postgres', true);
  select current_level into lvl from public.skill_states where user_id = a and drill_id = 'sprint';
  if lvl is distinct from 4 then raise exception 'RECORD FAIL: user B changed user A''s level (got %)', lvl; end if;
end $$;

rollback;
select 'RECORD RUN OK' as result;
