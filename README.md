# Wipe

Wipe is a web app for short daily training of five skills: memory, thinking, language, reaction time and mental arithmetic. Each drill is one screen, one task and an instant score. Your baseline test is **your own Day One**. It stays out of sight while you train, but your **Stats** page (from the home menu) always has it: Day One per skill with its date, where you are now, best standard tests, checkpoints, training levels and today's rounds. Once a week, at a random moment, a short version of Stats, "Your week vs Day One", pops up on the home screen (close it, or turn it off in Settings), and each checkpoint ends with a "You vs Day One" report. The only person you compete with is your past self.

Wipe shows how you improve on Wipe's own tests ("You've improved X% on Wipe's tests"). **It is not a medical product.** It does not claim to treat, cure or reverse anything, and gains on trained tasks may not carry over to everyday life.

> Status: first iteration. The focus is function. Visual design comes later.

## What it does

- **Accounts.** Sign up and log in with email and password (Supabase Auth). Each user can see only their own data (Postgres Row Level Security).
- **Baseline test (Day One).** One standard test per skill, with a practice try before each one. You can take a break between skills. Baseline results can never be changed.
- **Five drills.** Chain (memory), Pattern (thinking), Word Burst (language), Snap (reaction time) and Sprint (arithmetic, Zetamac-style).
- **Adaptive training.** Levels are data files. Chain and Pattern use a 3-up/1-down staircase. Word Burst, Snap and Sprint change level between runs. A session planner builds a 6- or 12-minute session each day. Once a drill has gone 7 days without a standard-settings score, one round of the session becomes a standard test (at most one per session), so the weakest-skill extras have data before the first checkpoint. Snap and Sprint can drop a level when accuracy is under 70% (Snap: false starts and too-fast taps count as misses; Sprint: wrong full-length answers count as misses).
- **Tests give no right/wrong messages**, with one exception (Word Burst, below). You see your score only at the end. Chain stops at your first mistake. Pattern uses published MaRs-IB puzzles with up to 30 seconds per puzzle in the test. Word Burst sends a word by itself as soon as you finish typing it (Enter and Space do nothing), counts all forms of a word (walk, walks, walked) once, and turns the box red with a short shake when no word can start with what you typed. Snap works like Human Benchmark: full screen, and you press to start each try.
- **Progress.** Results screen with PB, a Stats page (Day One, now, change, best standard test, checkpoint, level and a chart per skill, plus today's rounds), and a checkpoint every 28 days that repeats the baseline test and ends with a "You vs Day One" report. Besides checkpoints, only the Stats page and the weekly look back show Day One. Pages you have opened before show at once and refresh in the background.

## Tech stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Supabase (Auth + Postgres) · Vitest

## Setup

1. **Install Node.js** (v22 or later), for example `brew install node`.
2. **Install packages:** `npm install`
3. **Create a Supabase project** at [supabase.com](https://supabase.com) (the free plan is enough). Keep "Enable RLS on new tables automatically" on.
4. **Create the tables:** in Supabase → SQL Editor, paste and run each file in [`supabase/migrations/`](supabase/migrations/), in order:
   [`0001_init.sql`](supabase/migrations/0001_init.sql), then [`0002_record_drill_run.sql`](supabase/migrations/0002_record_drill_run.sql) (saves a run and its level together).
   Already set up before 0002? Run just `0002_record_drill_run.sql`; until then, saving a training run shows an error that asks for it.
   Optional: run [`supabase/tests/rls_check.sql`](supabase/tests/rls_check.sql) and [`supabase/tests/record_drill_run_check.sql`](supabase/tests/record_drill_run_check.sql) the same way. They should print `RLS OK` and `RECORD RUN OK`.
5. **Connect the app:** copy `.env.example` to `.env.local`, then fill in the Project URL and the **publishable** key from Supabase → Project Settings → API Keys. Never use or commit the secret/service-role key.
6. **Auth settings:** in Supabase → Authentication → URL Configuration, set **Site URL** to `http://localhost:3000`, and add `http://localhost:3000/**` to **Redirect URLs**.
7. **Run:** `npm run dev`, then open http://localhost:3000

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the app on http://localhost:3000 |
| `npm test` | Run the unit tests (Vitest) |
| `npm run lint` | Check the code with ESLint |
| `npm run build` | Make a production build |
| `npm run words` | Download the ENABLE word list and the AGID word forms again into `public/words/` |
| `npm run marsib` | Download the MaRs-IB puzzle images again into `public/marsib/` |

## Project structure

```
src/lib/drills/      drill definitions, level tables (levels.json) and the rules of each drill
src/lib/engine/      adaptive engine: staircase, level rules, planner, progress, checkpoints
src/lib/db/          all database access (Supabase)
src/lib/supabase/    Supabase clients and the login check (proxy)
src/components/      drill screens, results screen, baseline/checkpoint and session runners
src/app/             pages
supabase/            database schema and the security check
docs/superpowers/    design document and build plan
```

All rules (scoring, levels, planner) are plain TypeScript in `src/lib/` with tests next to them, separate from the UI.

## Credits

Word Burst checks words against the **ENABLE** word list (Enhanced North American Benchmark Lexicon), which is in the public domain.

Word Burst merges forms of the same word with **AGID** (Automatically Generated Inflection Database), Copyright 2000-2016 by Kevin Atkinson. The full copyright and permission notices are in [`public/words/AGID-LICENSE.txt`](public/words/AGID-LICENSE.txt).

Pattern uses the **Matrix Reasoning Item Bank (MaRs-IB)**: Chierchia, G., Fuhrmann, D., Knoll, L. J., Pi-Sunyer, B. P., Sakhardande, A. L., & Blakemore, S.-J. (2019). The matrix reasoning item bank (MaRs-IB): novel, open-access abstract reasoning items for adolescents and adults. *Royal Society Open Science*, 6(10), 190232. https://doi.org/10.1098/rsos.190232. Items from https://osf.io/g96f4/, licensed under [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) (see [`public/marsib/LICENSE.txt`](public/marsib/LICENSE.txt)). **Non-commercial use only:** if Wipe is ever sold or monetised, the Pattern puzzles must be replaced or licensed. MaRs-IB is not an IQ test, and Wipe does not use it as one.
