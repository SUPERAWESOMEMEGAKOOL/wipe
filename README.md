# Wipe

Wipe is a web app for short daily training of five skills: memory, thinking, language, reaction time and mental arithmetic. Each drill is one screen, one task and an instant score. Every result is compared with **your own Day One**, the baseline test you take when you start. The only person you compete with is your past self.

Wipe shows how you improve on Wipe's own tests ("You've improved X% on Wipe's tests"). **It is not a medical product.** It does not claim to treat, cure or reverse anything, and gains on trained tasks may not carry over to everyday life.

> Status: first iteration. The focus is function. Visual design comes later.

## What it does

- **Accounts.** Sign up and log in with email and password (Supabase Auth). Each user can see only their own data (Postgres Row Level Security).
- **Baseline test (Day One).** One standard test per skill, with a practice try before each one. You can take a break between skills. Baseline results can never be changed.
- **Five drills.** Chain (memory), Pattern (thinking), Word Burst (language), Snap (reaction time) and Sprint (arithmetic, Zetamac-style).
- **Adaptive training.** Levels are data files. Chain and Pattern use a 3-up/1-down staircase. Word Burst, Snap and Sprint change level between runs. A session planner builds a 6- or 12-minute session each day.
- **Progress.** Results screen with PB and "vs Day One", a profile per skill, and a checkpoint every 28 days that repeats the baseline test.

## Tech stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Supabase (Auth + Postgres) · Vitest

## Setup

1. **Install Node.js** (v22 or later), for example `brew install node`.
2. **Install packages:** `npm install`
3. **Create a Supabase project** at [supabase.com](https://supabase.com) (the free plan is enough). Keep "Enable RLS on new tables automatically" on.
4. **Create the tables:** in Supabase → SQL Editor, paste and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
   Optional: run [`supabase/tests/rls_check.sql`](supabase/tests/rls_check.sql) the same way. It should print `RLS OK`.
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
| `npm run words` | Download the ENABLE word list again into `public/words/` |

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
