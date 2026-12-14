# Daily Score Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace training levels with a daily score: each skill's first standard test of the day scores 0–1,000, and the day's score is the best three added up (out of 3,000). A full-screen reveal appears from the third skill on.

**Architecture:**
- **Scoring:** pure functions in `src/lib/engine/daily-score.ts` turn raw results into points and pick the best three.
- **Storage:** the day is a `sessions` row (`planned_drills = {"kind":"daily"}`); the runs that count carry its `session_id`. Locking sets `completed_at`.
- **Daily test:** the drill page's standard test is the daily test. After it saves, the page shows the results and, from the third skill on, the reveal overlay.
- **Removed:** the level engine, the old planned session and the level UI.

**Tech Stack:** Next.js 16 (App Router, client pages), React, Tailwind v4, Supabase JS, Vitest, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-14-daily-score-design.md`

## Global Constraints

- No database migration: use the existing `sessions` and `drill_runs` columns. `record_drill_run(run, state)` still needs `state`: pass `current_level = DRILLS[id].table.standardLevel`.
- "Today" follows the user's local clock (`startOfToday` in `src/lib/engine/today-fill.ts`).
- Only the first standard run of each drill in the day's open session counts. Runs after the lock, and replays, save with `session_id = null`.
- Baseline and checkpoint tests keep their fixed sets (Pattern `baselineSet()`, Word Burst letter P). Day One rows are never touched.
- Pattern daily items come only from `trainingPool(level)` (real MaRs-IB items, never baseline or practice items). The Word Burst daily letter comes from `["S","C","B","T","M"]`, never P.
- Score curves: exactly the anchor tables in the spec, joined by straight lines, clamped to 0–1000, rounded to whole points.
- Copy: no streaks, no urgency, no brain claims. Colours: Okabe–Ito. Respect `motion-safe:` for animations.
- Commits: on main (owner's standing choice), each ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A user replays a skill the same day: the second run must not change the day's score, and must save without a session.
2. A user presses "Use this score", then plays another skill: it is saved as practice, and the home score stays the same.
3. Fewer than three skills played: no reveal, and home shows "Today · n of 3".
4. The page stays open past midnight: yesterday's day session must not be reused (`getDaySession(startOfToday(now))`).
5. Snap scores are lower-is-better: 200 ms must score higher than 300 ms.

---

### Task 1: Score curves and the day's score

**Files:**
- Create: `src/lib/engine/daily-score.ts`
- Test: `src/lib/engine/daily-score.test.ts`

**Interfaces:**
- Produces:
  - `POINTS_ANCHORS: Record<DrillId, [raw: number, points: number][]>`, the spec's tables, ordered by raw score ascending.
  - `pointsFor(drillId: DrillId, raw: number): number`
  - `DAY_COUNT = 3`
  - `dayScore(runs: { drillId: DrillId; score: number }[]): { total: number; counted: { drillId: DrillId; points: number }[]; all: { drillId: DrillId; points: number }[] }`: the first run per drill counts; `counted` is the best 3 by points; `total` is their sum.

- [ ] **Step 1: Write the failing tests**
  - `pointsFor("snap", 275) === 500`, `pointsFor("snap", 140) === 1000`, `pointsFor("snap", 100) === 1000`, `pointsFor("snap", 700) === 0`, `pointsFor("snap", 200) > pointsFor("snap", 300)`.
  - `pointsFor("sprint", 40) === 500`; `pointsFor("sprint", 47.5) === 600` (halfway from 40→500 to 55→700).
  - `pointsFor("typing", 52) === 500`; `pointsFor("chain", 9) === 500`; `pointsFor("pattern", 7) === 500`; `pointsFor("word-burst", 12) === 500`.
  - Every drill: `pointsFor(d, -5)` and huge values stay within 0–1000.
  - `dayScore` with 4 drills ([snap 275 → 500, sprint 70 → 850, typing 90 → 850, chain 4 → 200]) has total 2200, counted is sprint, typing, snap, and all has length 4.
  - `dayScore` with a repeated drill counts only its first run.
  - `dayScore([])` has total 0.

- [ ] **Step 2: Run the tests and watch them fail**

  Run: `npx vitest run src/lib/engine/daily-score.test.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `daily-score.ts`.** Interpolate linearly between neighbouring anchors, clamp to the end anchors, and round. For Snap the anchors are listed by raw ascending (140→1000 … 600→0), so the same interpolation works.

- [ ] **Step 4: Run the tests and see them pass**

  Expected: PASS.

- [ ] **Step 5: Commit.** `feat: daily score curves (points out of 1,000) and best-3 day score`

### Task 2: Fresh daily content for Pattern and Word Burst

**Files:**
- Modify: `src/lib/drills/pattern/pattern.ts`, `src/lib/drills/word-burst/word-burst.ts`, `src/components/drills/PatternDrill.tsx`, `src/components/drills/WordBurstDrill.tsx`
- Test: `src/lib/drills/pattern/pattern.test.ts`, `src/lib/drills/word-burst/word-burst.test.ts`

**Interfaces:**
- Produces:
  - `dayKey(now: Date): number`: the local date as `yyyymmdd`. Put it in `src/lib/engine/today-fill.ts`.
  - `dailySet(day: number): { item: number; order: OptionId[] }[]` in `pattern.ts`: 12 items, 2 per level from 1 to 6, from `trainingPool(level)`, using `createRng(day)`.
  - `DAILY_LETTERS = ["S","C","B","T","M"]` and `dailyLetter(day: number): string` in `word-burst.ts`.

- [ ] **Step 1: Write the failing tests**
  - `dailySet`:
    - Has 12 items, with no baseline item and no `PRACTICE_ITEM`.
    - Has 2 items per level, easy to hard.
    - The same `day` gives the same set, and two different days give different sets.
  - `dailyLetter`: never `"P"` for days 20261201 to 20261231, and always in `DAILY_LETTERS`.
  - `dayKey(new Date(2026, 11, 14, 23, 0)) === 20261214`.

- [ ] **Step 2: Run the tests and watch them fail.**

- [ ] **Step 3: Implement the functions.** In `PatternDrill`, the `"standard"` mode uses `dailySet(dayKey(new Date()))` and `"baseline"` keeps `baselineSet()`. Both stay timed. In `WordBurstDrill`, `"standard"` uses `dailyLetter(dayKey(new Date()))` and `"baseline"` keeps `BASELINE_LETTER`. Checkpoints already run in `"baseline"` mode (`BatteryRunner.tsx`), so they keep the fixed set.

- [ ] **Step 4: Run the tests and see them pass**

  Run: `npx vitest run src/lib/drills`. Expected: PASS.

- [ ] **Step 5: Commit.** `feat: daily Pattern items and Word Burst letter change each day`

### Task 3: The day session in the database layer

**Files:**
- Create: `src/lib/engine/day.ts`, `src/lib/db/day.ts`
- Test: `src/lib/engine/day.test.ts`
- Modify: `src/lib/db/record-run.ts`, `src/lib/db/record-run.test.ts`

**Interfaces:**
- Produces (pure, `engine/day.ts`):
  - `type DayState = { sessionId: string | null; locked: boolean; runs: { drillId: DrillId; score: number }[] }`
  - `countsToday(day: DayState, drillId: DrillId): boolean`: false when locked or when the drill already has a counted run.
  - `isDailySession(planned: unknown): boolean`: true for `{ kind: "daily" }`.
- Produces (`db/day.ts`):
  - `getDay(sb, since: Date): Promise<DayState>`: the latest session started at or after `since` whose planned drills are daily, plus its runs (drill_id, score, ordered by started_at). Returns `{ sessionId: null, locked: false, runs: [] }` when there is none.
  - `ensureDaySession(sb, day: DayState): Promise<string>`: returns `day.sessionId`, or inserts `sessions { planned_drills: { kind: "daily" } }` and returns the new id.
  - `lockDay(sb, sessionId: string)`: reuses `completeSession`.
  - `getDailyHistory(sb): Promise<{ day: string; total: number }[]>`: every daily session, with nested `drill_runs(drill_id, score, started_at)`, turned into a total with `dayScore`, oldest first. `day` is the session's `started_at`.
- Changes `recordRun(sb, result, sessionId, pastRuns, runId)`:
  - No `prev`, `dayOne` or level logic.
  - Saves through `recordDrillRun(sb, result, sessionId, runId, { drillId, currentLevel: standardLevel, personalBest: {}, lastPlayedAt: result.startedAt })`.
  - Returns `{ history: number[] }` (the last 20 standard scores, including this one).

- [ ] **Step 1: Write the failing tests** for `countsToday`: true for an empty day, false when locked, false for a drill already in runs, and true for another drill. Write them for `isDailySession` too: true for `{kind:"daily"}`; false for an old plan array, `null` and `"daily"`. Update `record-run.test.ts` to the new signature and return shape, and assert that the state passed holds `standardLevel`.

- [ ] **Step 2: Run the tests and watch them fail.**

- [ ] **Step 3: Implement the functions.** `getDay` filters with `isDailySession` on the client, so old planned sessions from the same day are ignored.

- [ ] **Step 4: Run** `npx vitest run src/lib/engine/day.test.ts src/lib/db`. Expected: PASS.

- [ ] **Step 5: Commit.** `feat: the day as a session; runs count once per skill until locked`

### Task 4: The reveal overlay

**Files:**
- Create: `src/components/DayReveal.tsx`
- Modify: `src/app/globals.css` (add a `reveal-pop` keyframe: from opacity 0 and scale .92)

**Interfaces:**
- Consumes: `dayScore`, `DAY_COUNT` (Task 1).
- Produces:

  ```tsx
  DayReveal({ score, previousTotal, final, onUse, onMore, busy, error }: {
    score: ReturnType<typeof dayScore>;
    previousTotal: number | null;
    final: boolean;
    onUse: () => void;
    onMore: () => void;
    busy: boolean;
    error: string;
  })
  ```

- What it shows:
  - **Layout:** a fixed, full-screen backdrop (`bg-gray-900/60`) with a centred card. `role="dialog"`, `aria-modal`, and focus moves to the first button.
  - **Score:** the total as "1,840", with "/ 3,000" under it. Below that, the three counted skills, each with its points out of 1,000 (skill names from `SKILL_LABEL`).
  - **Change:** when `previousTotal !== null` and the total is higher, it shows "+N since your last score". When the total is the same, it shows "Same score: your best three didn't change".
  - **Buttons:** for `final`, the label is "Final score" with one button, "Done" (calls `onUse`). Otherwise there are two buttons: "Use this score" (`onUse`) and "Play more skills" (`onMore`).
  - **Escape:** acts like "Play more skills", or "Done" when final.

- [ ] **Step 1: Build it.** It's presentation only, with no logic beyond `dayScore`. tsc and eslint must stay clean.
- [ ] **Step 2: Commit.** `feat: full-screen day score reveal`

### Task 5: The drill page plays the daily test

**Files:**
- Modify: `src/app/drills/[id]/FreePlay.tsx`, `src/components/drill/ResultsScreen.tsx`

**Interfaces:**
- Consumes: `getDay`, `ensureDaySession`, `lockDay`, `countsToday` (Task 3); `pointsFor`, `dayScore`, `DAY_COUNT` (Task 1); `DayReveal` (Task 4); `recordRun` (new signature); `startOfToday` and `forgetLoad("home")`.

**What changes:**
- **Loading:** FreePlay loads `getDrillRuns`, `getTestResults` and `getDay(sb, startOfToday(new Date()))`. No skill states and no `ensureSkillStates`.
- **The button:** one button, "Today's test", in standard mode. The text under it is "Counts toward today's score." when `countsToday` is true. When it's false it says "Practice: today's score already has this skill." or, if locked, "Practice: today's score is set."
- **Saving:** when `countsToday`, the session id is `await ensureDaySession(...)`; otherwise it's `null`. After saving, call `forgetLoad("home")` so home reloads.
- **The results screen:**
  - No level, PB-at-level or level-up parts.
  - It shows the raw score, plus "N points" when the run counted, or "Practice" when it didn't.
  - The sparkline shows past standard scores.
  - The buttons are Again and Back.
- **When the reveal shows:** if the run counted and the day now has `>= DAY_COUNT` runs, show `DayReveal` over the results screen. `previousTotal` is the total before this run, or null when this is the third run. `final` is true when there are 6 runs.
- **The reveal's buttons:** "Use this score" or "Done" call `lockDay`, then close and reload. "Play more skills" closes it.
- **Removed:**
  - the "Training level" card
  - the `staleData` level guard
  - `levelUp`
  - the Training sparkline
  - the `offerLevelUp` and `onLevelUp` props in `ResultsScreen`
  - `summary`, if it's no longer used

- [ ] **Step 1: Make the changes.**
- [ ] **Step 2: Run `npx tsc --noEmit && npx eslint src && npx vitest run`.** Expected: clean and green.
- [ ] **Step 3: Commit.** `feat: drill page standard test is the daily test, with the score reveal`

### Task 6: Home shows the day's score

**Files:**
- Modify: `src/components/SiteHeader.tsx` (`loadHome` and `HomeData`), `src/app/page.tsx`

**What changes:**
- **Loading:** `HomeData` gains `day: DayState | null`, and `loadHome` loads `getDay(sb, startOfToday(new Date()))`.
- **The label:** under 3 counted runs it reads `Today · n of 3`. From 3 on it reads `Today · 1,840 / 3,000`, with `· final` added when locked or when there are 6 runs.
- **The brain:** its fill stays as it is (`todayFill`).

- [ ] **Step 1: Write a failing test** for a pure `homeDayLabel(day: DayState): string` in `src/lib/engine/day.ts`, covering 0 runs, 2 runs, 3 runs (a total with a thousands separator, using `toLocaleString("en-US")`), locked, and 6 runs.
- [ ] **Step 2: Watch it fail, implement it, and watch it pass.**
- [ ] **Step 3: Wire it into `page.tsx`.**
- [ ] **Step 4: Commit.** `feat: home shows today's score`

### Task 7: Statistics shows daily scores; level UI removed

**Files:**
- Modify: `src/lib/db/load.ts`, `src/lib/engine/stats.ts` (+test), `src/components/stats/SkillCard.tsx`, `src/components/stats/SkillGraphics.tsx`, `src/app/stats/page.tsx`
- Create: `src/components/stats/DailyScoreChart.tsx`

**What changes:**
- **Loading:** `loadStats` adds `daily: await getDailyHistory(sb)` and drops `getSkillStates`.
- **Stats data:** `DrillStats` drops `level` and `bestAtLevel`, and `buildStats` drops `states`. Update `stats.test.ts` to match.
- **Skill cards:** `SkillCard` drops `LevelMeter` and the "Training level" table row. Delete `LevelMeter` from `SkillGraphics`.
- **The new chart:** `DailyScoreChart({ days })`, a simple line or bar chart of totals over time with a 0–3000 axis, using the dataviz skill's guidance. It sits above "Each skill" under the heading "Daily score". With no days, it shows "Play three skills in a day to get your first score."

- [ ] **Step 1: Update `stats.test.ts`** (remove the level expectations), and watch tsc fail where the code still uses levels.
- [ ] **Step 2: Implement the changes.** Run `npx tsc --noEmit && npx vitest run`. Expected: clean and green.
- [ ] **Step 3: Commit.** `feat: daily score chart in Statistics; training level removed`

### Task 8: Delete the level engine and the old session

**Files:**
- Delete:
  - `src/app/today/` (page and loader), `src/components/SessionRunner.tsx`
  - in `src/lib/engine/`: `planner.ts`, `resume.ts`, `staircase.ts`, `between-runs.ts`, `fatigue.ts`, `level-history.ts`, `levels.ts`, `after-run.ts`, `missing-skill-states.ts`, `skill-state.ts`, and their tests
  - `src/lib/db/setup.ts`
  - from `src/lib/db/queries.ts`: `getLevelHistory`, `getOpenSession`, `getSessionRuns`, `getSkillStates`, `upsertSkillState`, `createSession`
- Modify:
  - the drill components: remove the `"training"` and `"practice"` level paths only where they read training levels. Practice inside the baseline flow stays.
  - `src/lib/drills/types.ts`: keep the `DrillMode` value `"training"` with the comment "old saved runs only".
  - `registry.ts`: drop `startFromBaseline` use if nothing reads it.
  - `src/app/baseline/page.tsx`: remove any `ensureSkillStates` call.
  - `progress.ts`: drop anything only the level engine used.
- Keep a local `SkillState`-shaped type in `record-run.ts` for the RPC argument.

- [ ] **Step 1: Delete and edit, letting tsc guide you.** `grep -rn "currentLevel\|staircase\|planSession\|startLevelFor\|ensureSkillStates" src` must return nothing outside the RPC state object.
- [ ] **Step 2: Run `npx tsc --noEmit && npx eslint src && npx vitest run`.** Expected: clean and green.
- [ ] **Step 3: Start the dev server on port 3123.** `curl` must return 200 for `/`, `/stats` and `/drills/snap`, and `/today` must return 404. Stop the server by its pid.
- [ ] **Step 4: Commit.** `refactor: remove the training-level engine and the planned session`

## Closing checks

- `npx tsc --noEmit && npx eslint src && npx vitest run`: everything is green.
- Update `CLAUDE.md` §5 with a short note: v1 engine replaced by the daily score, per the owner on 2026-12-14. Point to the spec.
