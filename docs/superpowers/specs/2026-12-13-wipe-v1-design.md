# Wipe v1 — Design

Date: 2026-12-13
Status: approved by owner (2026-12-13). Email + password only confirmed; hosting deferred to a later step.
Product context: [CLAUDE.md](../../../CLAUDE.md) (the full product spec). This document records the decisions for the **first iteration** only.

## 1. Intent

Build the first working version of Wipe: a web app where a user makes an account, takes a baseline test across the five skills, trains every day with adaptive drills, and sees their progress against their own Day One. All progress is saved to their account, so they can log in later (on any device) and see their history.

This iteration is about **function and the core loop**. Visual design is deliberately left for later.

## 2. Goals, non-goals, anti-goals

**Goals**
- Accounts: sign up, log in, log out, reset password (email + password).
- Five drills that work end to end, one per skill: **Chain, Pattern, Word Burst, Snap, Sprint**.
- Baseline flow with a practice trial before each drill; results saved as an immutable **Day One**.
- Adaptive daily training: level tables, 3-up/1-down staircase, between-run rule for timed drills, session planner.
- Results screen after each drill: score, PB delta, vs-Day-One delta, sparkline, Again / Next.
- Progress view per skill ("+X% vs Day One") and a 4-week Checkpoint.
- Trial-level data stored for every run.
- Unit tests for all engine and scoring logic.
- Public GitHub repo: `SUPERAWESOMEMEGAKOOL/wipe`.

**Non-goals (v1)**
- Visual design, branding, animations. Plain Tailwind only, readable and usable.
- The other drills (Number Hold, Back Step, Switch, Quick Logic, Read & Recall, Word Match, Pick, Hold Back).
- Social login (Google etc.), notifications, monetisation.
- Hosting/deployment. v1 runs on `localhost`.
- Full accessibility pass (colour-blind palettes, text size, reduced motion) — later, but avoid choices that block it.

**Anti-goals (failure even if it works)**
- Any dark pattern: streak guilt, loss-aversion copy, infinite loops, fake urgency, confetti.
- Medical or "brain age" claims. Copy says "You've improved X% on Wipe's tests."
- A user being able to read or change another user's data.
- Baseline (Day One) data being changed or overwritten.

## 3. Constraints

- Stack (owner's choice): **TypeScript, Next.js (App Router), React, Tailwind CSS**.
- Backend (owner's choice): **Supabase** — Auth + Postgres, Data API on, RLS on for all tables.
- Secrets never in git: `.env.local` is git-ignored; `.env.example` lists the variable names.
- Only the publishable (anon) key is used by the app. The secret/service-role key is never used.
- The repo is public; nothing private goes in it.

## 4. Approaches considered

**Storage: local-only vs accounts.** Local-only (browser storage) is much less work but loses data if the browser is cleared and can't be used across devices. **Owner picked accounts**, so progress can be viewed and accessed later.

**Accounts backend:**

| Option | Trade-off |
|---|---|
| **A. Supabase** (Auth + Postgres in one) | Free tier, one service, database-level protection (RLS). Owner must make a Supabase account; dependency on one vendor. |
| B. Auth.js + Prisma + own Postgres | Full control, all in repo, but much more code and security work to own as a beginner. |
| C. Clerk + separate database | Best ready-made login screens, but two services, data in two places, costs at scale. |

**Owner picked A (Supabase)**: free, one service, and the database itself enforces that each user only sees their own data.

## 5. Decisions

### 5.1 Project shape
- Next.js App Router, TypeScript strict mode, Tailwind, `@supabase/supabase-js` + `@supabase/ssr` (cookie-based sessions, middleware refreshes the session).
- **Pure logic is separate from UI.** Engine, scoring, generators and level tables live in `src/lib/` as plain TypeScript with no React and no Supabase, so they can be unit-tested.
- All database access goes through one module (`src/lib/db/`), so the rest of the app doesn't know about Supabase table shapes.
- Tests: **Vitest** for `src/lib/`. *(Builder's call: component tests are optional in v1.)*

### 5.2 Accounts
- Email + password, with email confirmation (Supabase default). Password reset by email.
- **An account is required before the baseline test** *(my call)*: Day One is saved straight to the account, so there is no "guest data" to move over later. The 3-screen intro is shown before sign-up.
- All app pages except intro, sign-up and log-in require a logged-in user.

### 5.3 Data model (Postgres, all tables with RLS: `user_id = auth.uid()`)

Follows CLAUDE.md §7, with these choices:

| Table | Notes |
|---|---|
| `profiles` | `id` = `auth.users.id`, `created_at`, `settings jsonb` (session length: `short`/`normal`). Created by a trigger on sign-up. |
| `test_results` | `kind` (`baseline`/`checkpoint`), `checkpoint_number` (null for baseline), `drill_id`, `raw_score`, `details jsonb` (all trials), `taken_at`. **Insert + select policies only — no update or delete**, so baseline rows can't be changed. Unique on (`user_id`, `drill_id`) where `kind = 'baseline'`. |
| `sessions` | `planned_drills jsonb`, `started_at`, `completed_at`. |
| `drill_runs` | `session_id`, `drill_id`, `level_start`, `level_end`, `score`, `accuracy`, `median_rt_ms` (nullable), `at_standard_settings bool`, `trials jsonb`, `started_at`, `duration_ms`. Insert + select only. |
| `skill_states` | (`user_id`, `drill_id`) primary key, `current_level`, `personal_best jsonb` (per level), `last_played_at`. |

- **Drills are not a database table** *(my call, differs from CLAUDE.md §7)*: drill definitions and level tables are versioned data files in the repo (`src/lib/drills/*/levels.json`), so they're easy to tune and review in git. `drill_id` is a text key (`chain`, `pattern`, `word-burst`, `snap`, `sprint`).
- Schema lives in SQL migration files in `supabase/migrations/`. Applied with the Supabase CLI (`supabase link` + `supabase db push`, needs the database password), with "paste into the SQL Editor" as a fallback.

### 5.4 The five drills

Every drill uses one shared frame: **intro → (practice) → task → instant score → results screen**. Each drill logs every trial.

| Drill | Task | Score | Level knob | Baseline (fixed, standard settings) |
|---|---|---|---|---|
| **Chain** | 3×3 grid; tiles light in sequence; repeat it. +1 tile per round. | Longest correct sequence | Sequence length, grid size, display speed | 3×3, start length 1, grows until 2 misses at the same length |
| **Pattern** | 3×3 matrix with one tile missing; pick the answer from options. | Accuracy + level reached | Number of rules combined, distractor similarity | Fixed set of 12 items |
| **Word Burst** | Type words starting with a given letter, 60 s. | Valid unique words | Letter difficulty tier | One fixed letter, 60 s |
| **Snap** | Screen changes colour after a random wait; tap. | Median ms | Foreperiod range | 7 valid trials |
| **Sprint** | Mental maths for a fixed time; correct answer auto-advances. | Correct answers | Operations, ranges, duration | Zetamac defaults, 120 s |

- **Pattern content is generated**, not licensed: puzzles are built from rules over shape, colour, count and size. Generation uses a seeded random generator, so the baseline set of 12 is identical for every user and every checkpoint.
- **Word Burst validation** uses a public-domain English word list (ENABLE), bundled in the repo. Plurals and other forms count as separate words only if they are in the list *(builder's call to refine)*.
- **Snap scoring**: median, taps < 100 ms discarded as anticipations, a tap before the change is a false start (flagged, trial repeated, counted in the details).
- **Sprint**: subtraction is addition in reverse, division is multiplication in reverse (whole, positive answers).

### 5.5 Baseline and Checkpoint
- Order: Chain → Pattern → Word Burst → Snap → Sprint (≈10 min).
- A practice trial before each drill. Practice results are not scored.
- The user can stop between drills; finished drills are saved, and the baseline resumes at the next drill.
- When all five are done: profile screen showing the five Day One results (no "brain age").
- **Checkpoint**: due 28 days after the last baseline/checkpoint. Same battery, same settings, never adapted. Stored as `kind = 'checkpoint'`. Report: "You vs Day One" per skill.

### 5.6 Adaptive engine (CLAUDE.md §5.2)
- **Levels as data**: each drill has a `levels.json` mapping level `L` → concrete parameters.
- **Starting level** from baseline: the level just below the baseline result (e.g. Chain span 7 → level for span 6).
- **Trial-by-trial drills** (Chain, Pattern): 3-up / 1-down staircase within a run.
- **Timed/score drills** (Word Burst, Snap, Sprint): between runs — score ≥ PB for this level twice in a row → offer level up; accuracy < 70% → drop a level.
- **Across sessions**: start at last level reached − 1.
- **Fatigue** *(my call on the exact rule)*: in a trial-by-trial drill, if the user gets 3 wrong in a row at or below the run's starting level, end the drill early.
- **Session planner**: `normal` ≈ 12 min, `short` ≈ 6 min, using an estimated duration per drill. Every skill comes up at least every 2 days. Extra rounds go to the skill with the smallest gain vs Day One, capped at 40% of the session.
- **Progress index**: `(median of last 5 runs at standard settings − Day One) / Day One`, inverted for Snap. Only runs flagged `at_standard_settings` (plus checkpoints) count. Shown as "+X% vs Day One".

### 5.7 Screens (functional, unstyled)
`/` intro (3 screens) → `/signup`, `/login`, `/reset-password` → `/baseline` (runs the battery) → `/profile` (Day One + progress per skill) → `/today` (today's session, drill by drill) → drill page with results screen → `/checkpoint` (when due) → `/drills/[id]` (play one drill freely, history and sparkline).

## 6. What is left to the builder
- Exact numbers in each level table (start with sensible values; they are data and easy to tune).
- The Pattern generator's rule set and how distractors are made.
- Letter tiers for Word Burst and the fixed baseline letter.
- Estimated durations per drill for the planner.
- Component/file structure inside `src/app` and `src/components`.

## 7. Setup steps (one time)
1. Install Node.js LTS with Homebrew.
2. Owner creates the Supabase project (done), turns on Email login, sets Site URL to `http://localhost:3000`.
3. Owner pastes Project URL + publishable key into `.env.local`.
4. Apply migrations to the Supabase project.
5. Create the public GitHub repo `SUPERAWESOMEMEGAKOOL/wipe` and push.
