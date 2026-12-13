-- 0003: allow the new Typing drill ("typing") in every table that lists the drills.
-- Run once in Supabase → SQL Editor (paste this file's contents). Safe to run again.

alter table public.test_results drop constraint if exists test_results_drill_id_check;
alter table public.test_results add constraint test_results_drill_id_check
  check (drill_id in ('chain', 'pattern', 'word-burst', 'snap', 'sprint', 'typing'));

alter table public.drill_runs drop constraint if exists drill_runs_drill_id_check;
alter table public.drill_runs add constraint drill_runs_drill_id_check
  check (drill_id in ('chain', 'pattern', 'word-burst', 'snap', 'sprint', 'typing'));

alter table public.skill_states drop constraint if exists skill_states_drill_id_check;
alter table public.skill_states add constraint skill_states_drill_id_check
  check (drill_id in ('chain', 'pattern', 'word-burst', 'snap', 'sprint', 'typing'));
