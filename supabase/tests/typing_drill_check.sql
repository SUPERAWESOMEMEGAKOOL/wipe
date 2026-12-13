-- Checks the Typing drill migration (0003). Paste into Supabase → SQL Editor → Run.
-- It makes one fake user inside a transaction and then rolls everything back,
-- so nothing is saved. If something is wrong, you see an error starting "TYPING FAIL".
-- If everything works, the result is one row: "TYPING OK".
begin;

do $$
declare
  a uuid := gen_random_uuid();
  outcome text;
begin
  insert into auth.users (id, instance_id, aud, role, email)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'typing-a@example.invalid');

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);

  -- A Typing baseline result can be saved.
  insert into public.test_results (user_id, kind, checkpoint_number, drill_id, raw_score, details)
  values (a, 'baseline', null, 'typing', 52, '{}'::jsonb);

  -- A Typing training run and its level can be saved.
  outcome := public.record_drill_run(
    jsonb_build_object(
      'id', gen_random_uuid(), 'session_id', null, 'drill_id', 'typing', 'mode', 'training', 'level_start', 3, 'level_end', 3,
      'score', 52, 'accuracy', 0.96, 'median_rt_ms', null, 'at_standard_settings', true, 'ended_early', false,
      'trials', '[]'::jsonb, 'started_at', '2026-06-10T12:00:00Z', 'duration_ms', 60000),
    jsonb_build_object('drill_id', 'typing', 'current_level', 3, 'personal_best', '{"3": 52}'::jsonb, 'last_played_at', '2026-06-10T12:00:00Z'));
  if outcome <> 'saved' then raise exception 'TYPING FAIL: saving a run returned %', outcome; end if;

  -- Unknown drills are still refused.
  begin
    insert into public.test_results (user_id, kind, checkpoint_number, drill_id, raw_score, details)
    values (a, 'baseline', null, 'juggling', 1, '{}'::jsonb);
    raise exception 'TYPING FAIL: an unknown drill was accepted';
  exception when check_violation then null;
  end;
end $$;

select 'TYPING OK' as result;
rollback;
