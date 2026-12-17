# Remove the Thinking skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the Thinking skill and its Pattern drill; Wipe trains five skills.

**Architecture:** `DRILL_ORDER`, `SKILL_ORDER` and the `Skill`/`DrillId` types drive every page, so removing `pattern`/`thinking` there (and the code that only they use) removes it everywhere. Saved `pattern` rows stay in the database and are dropped when loaded.

**Tech Stack:** Next.js 16, TypeScript, Supabase, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-remove-thinking-design.md`

## Global Constraints

- No database migration; never delete or change saved rows.
- Copy says "five skills: memory, language, reaction time, mental arithmetic and typing".

## Review Focus

1. A user whose saved baseline includes a Pattern row: home, Stats, checkpoint, weekly look back load without errors and ignore it (Task 1 test).
2. A user who did Pattern today: today's score and brain fill ignore it (`getDay` already filters with `isDrillId`; Task 1 makes it the shared one).
3. A user with a baseline missing only Pattern: baseline counts as complete (Task 2 battery test).
4. `/drills/pattern` and `/training/thinking` give the not-found page (existing `notFound()` checks on `DRILL_ORDER` / `isSkill`).
5. A user whose `profiles.settings.practiced` lists `pattern`: filtered by `isDrillId` already.

---

### Task 1: One shared `isDrillId`, and test results drop unknown drills

**Files:**
- Modify: `src/lib/drills/registry.ts` (add `isDrillId`), `src/lib/db/queries.ts`, `src/lib/db/day.ts` (use it, delete local copies), `src/lib/db/mappers.ts`
- Test: `src/lib/db/mappers.test.ts`

**Interfaces:**
- Produces: `isDrillId(v: unknown): v is DrillId` in `registry.ts`; `rowsToTestResults(rows: TestResultRow[]): TestResult[]` in `mappers.ts` (maps known rows with `rowToTestResult`, skips rows whose `drill_id` is not a current drill). `getTestResults` returns `rowsToTestResults(data)`.

- [ ] Step 1: test `"test results skip drills Wipe no longer has"`: two rows, `drill_id` `"chain"` and `"retired-drill"` → result has length 1 and `drillId` `"chain"`.
- [ ] Step 2: `npm test -- mappers` → FAIL (`rowsToTestResults` not exported).
- [ ] Step 3: implement as above.
- [ ] Step 4: `npm test` → all pass.
- [ ] Step 5: commit `fix: ignore saved results for drills Wipe no longer has`.

### Task 2: Remove Thinking and Pattern from the app

**Files:**
- Delete: `src/lib/drills/pattern/`, `src/components/drills/PatternDrill.tsx`, `src/components/training/ThinkingGuide.tsx`, `src/components/training/ThinkingTasks.tsx`, `src/lib/training/thinking-guide.ts`, `src/lib/training/thinking-guide.test.ts`
- Modify: `src/lib/drills/types.ts` (drop `"thinking"`, `"pattern"`), `registry.ts` (order, labels, `DRILLS`), `src/lib/engine/daily-score.ts`, `src/components/drill/format.ts`, `src/components/drills/index.ts`, `src/app/training/[skill]/page.tsx` (guide + MaRs-IB credit line), `src/lib/training/lessons.ts` (thinking lesson; "six skills" comment), `src/components/home/BrainStage.tsx` (`PLACE.thinking`), `src/components/home/brain-mesh.ts` (`thinking` anchor), `src/app/globals.css` (thinking-guide styles)
- Tests to update: `registry.test.ts` (five drills: `["chain", "word-burst", "snap", "sprint", "typing"]`), `battery.test.ts`, `day.test.ts` ("final after all five skills"; replace pattern runs), `daily-score.test.ts`, `lessons.test.ts`

- [ ] Step 1: update tests to the five-skill expectations; add battery test `"baseline is complete with the five current skills even without Pattern"`.
- [ ] Step 2: `npm test` → FAIL on the registry order.
- [ ] Step 3: make the removals; `npx tsc --noEmit` finds anything left.
- [ ] Step 4: `npx tsc --noEmit && npm run lint && npm test` → clean, all pass.
- [ ] Step 5: commit `feat: remove the Thinking skill and the Pattern drill`.

### Task 3: Images, script, copy and docs

**Files:**
- Delete: `public/marsib/`, `scripts/import-marsib.ts`; remove `"marsib"` from `package.json` scripts
- Modify: `src/app/welcome/page.tsx`, `src/app/layout.tsx` (five-skill copy), `README.md` (five skills, drop Pattern/MaRs-IB lines and script row), `CLAUDE.md` (note under §3.2 and §4: "Removed (owner, 2026-12-17)", pointing to the spec)

- [ ] Step 1: make the changes; `grep -rni "pattern\|thinking\|marsib\|six skills" src scripts README.md package.json` shows only unrelated hits (e.g. Word Burst's `THINKING_PAUSE_MS`).
- [ ] Step 2: `npm run build` → succeeds.
- [ ] Step 3: commit `chore: drop the MaRs-IB images and five-skill copy`.
