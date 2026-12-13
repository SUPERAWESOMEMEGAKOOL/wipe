# Wipe

Wipe is a web app for short daily training of six skills: memory, thinking, language, reaction time, mental arithmetic and typing. Each drill is one screen, one task and an instant score. Your baseline test is **your own Day One**. It stays out of sight while you train, but your **Stats** page (from the home menu) always has it: Day One per skill with its date, where you are now, best standard tests, checkpoints and training levels, as charts. Once a week, at a random moment, a short version of Stats, "Your week vs Day One", pops up on the home screen (close it, or turn it off in Settings), and each checkpoint ends with a "You vs Day One" report. The only person you compete with is your past self.

Wipe shows how you improve on Wipe's own tests ("You've improved X% on Wipe's tests"). **It is not a medical product.** It does not claim to treat, cure or reverse anything, and gains on trained tasks may not carry over to everyday life.

> Status: first iteration. The focus is function. Visual design comes later.

## What it does

- **Accounts.** Sign up and log in with email and password (Supabase Auth). Each user can see only their own data (Postgres Row Level Security).
- **Baseline test (Day One).** One standard test per skill. Before each test you choose "Take the test" or, the first time only, "Practice first" (a short try that does not count); once a test has been practised, the practice option is no longer shown (saved in your profile). Each drill's page also offers Practice until it has been done once. You can take a break between skills. Baseline results can never be changed.
- **Six drills.** Chain (memory), Pattern (thinking), Word Burst (language), Snap (reaction time), Sprint (arithmetic, Zetamac-style) and Keys (typing, Monkeytype-style: type common English words for 60 seconds; the score is WPM from correctly typed words, with raw speed and keystroke accuracy kept too). Typing joined the baseline later: people who took their baseline before it take a one-off Typing test, which becomes Typing's Day One, and checkpoints they finished earlier stay finished.
- **Adaptive training.** Levels are data files. Chain and Pattern use a 3-up/1-down staircase. Word Burst, Snap, Sprint and Keys change level between runs. A session planner builds a 6- or 12-minute session each day. Once a drill has gone 7 days without a standard-settings score, one round of the session becomes a standard test (at most one per session), so the weakest-skill extras have data before the first checkpoint. Snap and Sprint can drop a level when accuracy is under 70% (Snap: false starts and too-fast taps count as misses; Sprint: wrong full-length answers count as misses).
- **Tests give no right/wrong messages**, with one exception (Word Burst, below). You see your score only at the end. Chain stops at your first mistake. Pattern uses published MaRs-IB puzzles with up to 30 seconds per puzzle in the test. Word Burst sends a word by itself as soon as you finish typing it (Enter and Space do nothing), counts all forms of a word (walk, walks, walked) once, and turns the box red with a short shake when no word can start with what you typed. Snap works like Human Benchmark: full screen, and you press to start each try.
- **Home page.** On wide screens the menu is listed down the left at the brain's height (Today's training, Statistics, Settings, Log out, plus Baseline or Checkpoint when one is waiting) and the brain sits right of centre; narrow screens and the other pages use the three-line menu. A spinning network brain on an off-white page, with a few grey stars toward the top that blink now and then (still with reduced motion). The brain fills from the bottom with a flat grey liquid whose surface sways a little (still with reduced motion), as you do each drill today (a training round or a test): one sixth per drill, full when all six are done; it starts empty again the next day. The font is Montserrat (SIL Open Font License).
- **Progress.** Results screen with PB, a Stats page (an overview, then each skill as pictures: a chart of every standard test against a dashed Day One line, bars for Day One, now, best and the last checkpoint, and a training-level meter), and a checkpoint every 28 days that repeats the baseline test and ends with a "You vs Day One" report. Besides checkpoints, only the Stats page and the weekly look back show Day One. Pages you have opened before show at once and refresh in the background.

## Tech stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Supabase (Auth + Postgres) · Vitest

## Setup

1. **Install Node.js** (v22 or later), for example `brew install node`.
2. **Install packages:** `npm install`
3. **Create a Supabase project** at [supabase.com](https://supabase.com) (the free plan is enough). Keep "Enable RLS on new tables automatically" on.
4. **Create the tables:** in Supabase → SQL Editor, paste and run each file in [`supabase/migrations/`](supabase/migrations/), in order:
   [`0001_init.sql`](supabase/migrations/0001_init.sql), then [`0002_record_drill_run.sql`](supabase/migrations/0002_record_drill_run.sql) (saves a run and its level together), then [`0003_typing_drill.sql`](supabase/migrations/0003_typing_drill.sql) (allows the Typing drill).
   Already set up? Run only the files you have not run yet; until then, saving shows an error that names the file to run.
   Optional: run [`supabase/tests/rls_check.sql`](supabase/tests/rls_check.sql) , [`supabase/tests/record_drill_run_check.sql`](supabase/tests/record_drill_run_check.sql) and [`supabase/tests/typing_drill_check.sql`](supabase/tests/typing_drill_check.sql) the same way. They should print `RLS OK`, `RECORD RUN OK` and `TYPING OK`.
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
| `npm run typing-words` | Download the New General Service List again into `public/words/typing.txt` (the Typing drill's words) |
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

Keys (typing) uses words from the **New General Service List (NGSL) 1.2**: Browne, C., Culligan, B., & Phillips, J. (2013). The New General Service List. https://www.newgeneralservicelist.com. Licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `public/words/typing.txt` is an adapted version (lowercase, letters only, in frequency order) and is shared under the same licence (see [`public/words/typing.LICENSE.txt`](public/words/typing.LICENSE.txt)).

