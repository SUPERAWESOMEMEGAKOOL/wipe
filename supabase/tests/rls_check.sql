-- Checks the security rules. Paste into Supabase → SQL Editor → Run.
-- It makes two fake users inside a transaction and then rolls everything back,
-- so nothing is saved. If a rule is broken, you see an error starting "RLS FAIL".
-- If all rules work, the result is one row: "RLS OK".
begin;

do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  n int;
begin
  insert into auth.users (id, instance_id, aud, role, email)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-a@example.invalid'),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-b@example.invalid');

  -- Act as user A.
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);

  select count(*) into n from public.profiles;
  if n <> 1 then raise exception 'RLS FAIL: user A should see exactly 1 profile, saw %', n; end if;

  insert into public.test_results (kind, drill_id, raw_score, details) values ('baseline', 'chain', 5, '{}');

  update public.test_results set raw_score = 99;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS FAIL: a baseline result was changed'; end if;

  delete from public.test_results;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS FAIL: a baseline result was deleted'; end if;

  begin
    insert into public.test_results (kind, drill_id, raw_score, details) values ('baseline', 'chain', 6, '{}');
    raise exception 'RLS FAIL: a second baseline for the same drill was saved';
  exception when unique_violation then null;
  end;

  -- Act as user B.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);

  select count(*) into n from public.test_results;
  if n <> 0 then raise exception 'RLS FAIL: user B can see user A''s results'; end if;

  begin
    insert into public.test_results (user_id, kind, drill_id, raw_score, details) values (a, 'baseline', 'snap', 250, '{}');
    raise exception 'RLS FAIL: user B saved a result for user A';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;
select 'RLS OK' as result;
