# Training Guides Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A "Training" menu item that scrolls the front page to a section of six skill boxes. Each box opens a page of tips and guides for that skill.

**Architecture:** The lessons are typed static data in `src/lib/training/lessons.ts`. One dynamic route, `/training/[skill]`, displays them. The front page becomes scrollable, with a `#training` section below the existing first screen.

**Tech Stack:** Next.js (App Router), React, Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-14-training-guides-design.md`

## Global Constraints
- The section heading is exactly "Training", with **no intro line** under it.
- Menu order: … Statistics, **Training**, Settings. The Training item's href is `/#training`.
- Box order is the same as the front page's `SKILL_ORDER`: thinking, reaction, memory, arithmetic, language, typing.
- The tips are the same for everyone. Nothing is saved or tracked, and signed-out visitors can see them too.
- Copy: only well-known techniques, with the source named where there is one. Never claim to treat, fix or change the brain. Never write "brain training works" or anything that promises transfer.
- Reduced motion: the scroll jumps instead of animating.

## Review Focus
- An unknown skill in the URL (`/training/foo`) → a 404, not a crash. (Task 2: test `isSkill`.)
- Opening `/#training` from another page → the front page loads already at the section, not at the top. (Task 3: manual check.)
- A narrow phone → the first screen still fits exactly, and the boxes are in 2 columns below it. (Task 3: manual check.)
- The brain's hover/tap handling must still work once the page scrolls. (Task 3: manual check.)
- Every skill has lessons, and every lesson has a title and a body. (Task 1: data test.)

---

### Task 1: Lesson data

**Files:**
- Create: `src/lib/training/lessons.ts`
- Test: `src/lib/training/lessons.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface Lesson { title: string; body: string[]; example?: string[]; source?: string }
  export interface SkillGuide { skill: Skill; teaser: string; lessons: Lesson[] }
  export const GUIDES: Record<Skill, SkillGuide>;
  export function isSkill(s: string): s is Skill;
  ```

- [ ] Step 1: Write a test. For every `Skill`, `GUIDES[skill]` has a teaser and 3–5 lessons, and every lesson has a non-empty title and body. `isSkill("typing")` is true, and `isSkill("foo")` is false.
- [ ] Step 2: `npx vitest run src/lib/training` → FAIL (module missing).
- [ ] Step 3: Write the data. The lesson topics:
  - **thinking (Pattern):** read one feature at a time (shape, count, colour, position) along the rows, then along the columns (Carpenter, Just & Shell, 1990); picture the answer before looking at the options (Vigneau et al., 2006); rule out options that break a rule you've found; 30 s per item, so move on rather than stall.
  - **reaction (Snap):** sit ready with a finger resting on the key or screen; keep your eyes on the middle; react to the change rather than guessing the timing (early presses are thrown out); a few warm-up tries; device lag note.
  - **memory (Chain):** chunk the sequence into groups of 3–4 (Miller, 1956; Cowan, 2001); trace the path as a shape; label the tiles with names or numbers and rehearse them silently; the method of loci for longer sequences (Dresler et al., 2017).
  - **arithmetic (Sprint):** add left to right / make tens; subtract by counting up; multiply by splitting (14×7 = 10×7 + 4×7); know the 2–12 tables cold; division is multiplication backwards; the answer moves on as soon as it's typed correctly.
  - **language (Word Burst):** work through second letters in order (sa-, se-, si-…); clustering and switching (Troyer, Moscovitch & Winocur, 1997); think in categories (food, places, verbs); forms of one word count once, so go for new roots.
  - **typing (Keys):** home row and finger assignments; eyes on the screen, not the keyboard (Feit, Weir & Oulasvirta, 2016); accuracy first, then speed; relaxed posture and wrists.
- [ ] Step 4: `npx vitest run src/lib/training` → PASS.
- [ ] Step 5: Commit `feat: training lesson data`.

### Task 2: Skill training page

**Files:**
- Create: `src/app/training/[skill]/page.tsx`

**Interfaces:**
- Consumes: `GUIDES`, `isSkill` (Task 1); `Page`, `Card`, `LinkButton` from `@/components/ui`; `DRILL_ORDER`, `DRILLS`, `SKILL_LABEL` from the registry.

- [ ] Step 1: Server component: `params: Promise<{ skill: string }>`. If `!isSkill(skill)`, call `notFound()`. Add `generateStaticParams` for all six skills.
- [ ] Step 2: Render `<Page label="Training" title={SKILL_LABEL[skill]}>`, then one `Card` per lesson (title, paragraphs, the example in a grey mono block if there is one, the source in small grey text). After the lessons: `LinkButton` "Try it in a standard test" → `/drills/<the skill's drill id>`, and Back → `/#training`.
- [ ] Step 3: `npx tsc --noEmit && npx eslint src/app/training` → clean. Open `/training/typing` and `/training/foo` (404) in `npm run dev`.
- [ ] Step 4: Commit `feat: training page per skill`.

### Task 3: Front page section and menu item

**Files:**
- Create: `src/components/home/TrainingSection.tsx`
- Modify: `src/app/page.tsx`, `src/components/SiteHeader.tsx` (`menuItems`), `src/app/globals.css`

**Interfaces:**
- Produces: `TrainingSection(): JSX` → `<section id="training">` with an `<h2>Training</h2>` and 6 `Link` boxes to `/training/<skill>`, each showing `SKILL_LABEL` and `GUIDES[skill].teaser`.

- [ ] Step 1: In `menuItems`, insert `{ href: "/#training", label: "Training" }` between Statistics and Settings (signed-in list). Signed-out visitors reach the section by scrolling.
- [ ] Step 2: Front page: change the outer `h-dvh overflow-hidden` wrapper so that the existing header + `main` + recap stay a `h-dvh` first screen, and put `<TrainingSection />` after it. The page then scrolls normally.
- [ ] Step 3: `globals.css`: `html { scroll-behavior: smooth }` inside `@media (prefers-reduced-motion: no-preference)`. Add `scroll-mt` on the section so the header doesn't cover it.
- [ ] Step 4: Box grid: `grid-cols-2 md:grid-cols-3`, the same white-and-grey card look as the existing cards.
- [ ] Step 5: `npm test && npx tsc --noEmit && npm run lint` → all pass. In `npm run dev`, check the Review Focus items: the menu link from the front page and from `/stats`, a narrow window, and the brain's hover/tap.
- [ ] Step 6: Commit `feat: Training section on the front page and in the menu`.
