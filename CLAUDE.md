# Wipe — Product Context for Claude Code

> Feed this file to Claude Code as the starting context (e.g. save it as `CLAUDE.md` or `docs/CONTEXT.md` in the repo).
> It describes **what** to build and **why**. The tech stack and platform are not yet decided: ask the owner before choosing one.

---

## 1. What Wipe is

**Wipe** is a "rehab for the brain": an app that helps people rebuild the abilities that doomscrolling wears down — memory, thinking, language, reaction speed and mental arithmetic.

- **Name:** Wipe (just "Wipe"). Final.
- **Audience:** everyone.
- **Feel:** like [Human Benchmark](https://humanbenchmark.com/), but built for **training over time** instead of one-off testing. One screen, one task, an instant score, and a clear history of personal bests.
- **Core promise:** "Better than you were before." The only person you compete with is your past self: every score is shown against **your own baseline (day one)**.

### What Wipe is NOT
- **Not a habit tracker** or screen-time blocker (not Opal / one sec style). No app blocking, no usage tracking, no streak-guilt.
- **Not a feed.** No infinite content, no autoplay, no slot-machine rewards, no confetti spam.
- **Not a medical product.** Do not claim to treat, cure or reverse brain damage. Brain-training transfer to everyday life is weakly supported, and the FTC fined Lumosity $2M in 2016 for unsupported claims. Copy should talk about *getting better at the skills Wipe trains* and *tracking your own progress*.

---

## 2. Core user flow

```
First launch
  └─ Short intro (what Wipe is, ~3 screens max)
  └─ BASELINE TEST: one short test per skill (all 5 skills, ~10–12 min total)
  └─ Baseline saved as the permanent "Day One" reference
  └─ Results screen: a profile across the 5 skills (no "brain age" gimmicks)

Every day after
  └─ "Today's training": a short adaptive session (~10–15 min), built from the user's baseline + recent results
  └─ Each drill: one screen → one task → instant score → mini chart vs. personal best and Day One
  └─ Session summary: what improved, compared to Day One

Every 4 weeks
  └─ CHECKPOINT: re-run the baseline test battery → "You vs. Day One" report per skill
```

---

## 3. The five skills and their drills

Each drill is **one screen, one task, an instant score**, with history kept. Drill names are placeholders.

### 3.1 Memory
| Drill | Task | Score | Difficulty knob |
|---|---|---|---|
| **Chain** | Tiles light up in a sequence; repeat it. The sequence grows by 1 each round. | Longest sequence | Sequence length, grid size, display speed |
| **Number Hold** | A number flashes, then the user types it back. It grows by 1 digit each round. | Digit span | Digits, display time |
| **Back Step** (n-back) | Tap when the current item matches the one N items back. | Accuracy (hits − false alarms) | N (1, 2, 3…), stimulus speed |

Refs: [Human Benchmark](https://humanbenchmark.com/) (sequence/number memory), [Brain Workshop](https://brainworkshop.sourceforge.net/) (n-back).

### 3.2 Thinking

> **Removed (owner, 2026-12-17):** the Thinking skill and its Pattern drill were taken out; Wipe has five skills. Saved Pattern results stay in the database and are not loaded. See `docs/superpowers/specs/2026-12-17-remove-thinking-design.md`. The table below is kept for reference.
| Drill | Task | Score | Difficulty knob |
|---|---|---|---|
| **Pattern** | 3×3 grid of shapes with one missing; pick the tile that completes it (matrix reasoning). | Accuracy + level reached | Number of rules combined, distractor similarity |
| **Switch** | Sort cards by colour or shape; the rule changes without warning. | Correct sorts per minute | Switch frequency, number of rules, time limit |
| **Quick Logic** | Timed run of short logic puzzles. | Puzzles solved | Puzzle tier, time per puzzle |

Refs: [Cambridge Brain Sciences tasks](https://www.cambridgebrainsciences.com/science/tasks), [matrix reasoning example](https://www.123test.com/raven-s-progressive-matrices-test), [Lichess Puzzle Storm](https://lichess.org/page/storm) (timed run format).

### 3.3 Language
| Drill | Task | Score | Difficulty knob |
|---|---|---|---|
| **Word Burst** | Type as many words as possible starting with a given letter (or in a category) in 60 s. | Valid unique words | Letter/category difficulty |
| **Read & Recall** | Read a passage, then answer questions with the text hidden. | % correct | Passage length & complexity, question type |
| **Word Match** | Pick the closest synonym from four options. | % correct, adaptive level | Word frequency (common → rare) |

Refs: [Verbal fluency test](https://en.wikipedia.org/wiki/Verbal_fluency_test), [OpenLearn on verbal fluency](https://www.open.edu/openlearn/body-mind/psychology/verbal-fluency).

### 3.4 Reaction time
| Drill | Task | Score | Difficulty knob |
|---|---|---|---|
| **Snap** | The screen changes colour; tap as fast as possible. | Median ms | Random wait before the change (foreperiod) |
| **Pick** | One of N boxes lights up; hit it (choice reaction). | Median ms + accuracy | N choices (2 → 4 → 6) |
| **Hold Back** (go/no-go) | Tap on green, hold back on red. | Speed + commission errors | No-go ratio, stimulus speed |

Scoring rules: use the **median** reaction time, not the mean. Throw out taps under ~100 ms (anticipations). Penalise or flag false starts.
Refs: [Human Benchmark reaction test](https://humanbenchmark.com/), [Deary-Liewald reaction task](https://psytoolkit.org/experiment-library/deary_liewald.html), [Go/no-go](https://psytoolkit.org/experiment-library/go-no-go.html).

### 3.5 Arithmetic (Zetamac-style)
| Drill | Task | Score | Difficulty knob |
|---|---|---|---|
| **Sprint** | As many mental-math problems as possible in a fixed time. Typing the correct answer auto-advances (no Enter key). | Correct answers | Operations, number ranges, duration |

Zetamac defaults, used as the "standard" test: **120 s**; addition 2–100 + 2–100; subtraction = addition in reverse (positive answers); multiplication 2–12 × 2–100; division = multiplication in reverse (whole answers). +1 per correct answer.
Training levels can start smaller (e.g. single digits, + and − only, 60 s) and grow toward and past the defaults.
Refs: [Zetamac settings and score bands](https://quantvault.org/zetamac-practice.html).

---

## 4. Baseline test (onboarding)

- One **standardised** short test per skill, with fixed parameters (not adaptive in difficulty, though span tests naturally grow until failure):
  - Memory → Chain (until the first miss; changed by the owner in v1.1) + Number Hold
  - ~~Thinking → Pattern~~ (removed 2026-12-17) (fixed set of 12 MaRs-IB items, 30 s each; owner rule: use only established, openly licensed tests, never self-made items)
  - Language → Word Burst (60 s) + Word Match (fixed set)
  - Reaction → Snap (5 trials, median; full screen, press to start each try, like Human Benchmark)
  - Arithmetic → Sprint at Zetamac defaults, **120 s**
- Total ≈ 10–12 minutes. Allow pausing between skills.
- Store the raw results permanently as **Day One**. Never overwrite them. Checkpoints are stored separately.
- Run a short practice trial before each test so the score measures ability, not confusion about the rules.
- **Known caveat:** scores rise a lot between the first and second test just from familiarity with the task. Research shows the biggest jump between baseline and the second session, with gains levelling off after about 3 months ([Bartels et al., 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2955045/)). So:
  - Keep the claim honest: "You've improved X% on Wipe's tests."
  - Consider showing progress against Day One *and* against the first Checkpoint.

---

## 5. Adaptive engine (how training gets tailored)

### 5.1 Research the design is based on
| Principle | What it says | Source |
|---|---|---|
| **The 85% rule** | Learning is fastest when you get about 15% of trials wrong, so training should sit around 85% accuracy. | [Wilson et al., 2019, *Nature Communications*](https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579) |
| **Staircase methods** | Simple up/down rules home in on a target accuracy. Example: "3 right → harder, 1 wrong → easier" settles at ≈79% accuracy. | [Levitt, 1971 (PDF)](https://moodle2.units.it/pluginfile.php/553227/mod_resource/content/0/Levitt_1971_SCALA.pdf) |
| **Desirable difficulties** | Practice that is a bit hard (spacing, variety, recalling from memory) builds longer-lasting skill than easy practice. | [Bjork & Bjork](https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf), [APS overview](https://www.psychologicalscience.org/observer/desirable-difficulties) |
| **Spacing** | Short sessions spread over days beat one long cram session. | [Cepeda et al., 2006](https://pubmed.ncbi.nlm.nih.gov/16719566/) |
| **Retrieval practice** | Recalling information strengthens it more than re-reading (relevant to Read & Recall). | [CMU on retrieval practice](https://www.cmu.edu/teaching/resources/instructionalstrategies/activelearningstrategies/retrievalpractice/) |
| **Adaptive vs. fixed training** | Mixed evidence. Some studies find adaptive difficulty transfers better ([example](https://pmc.ncbi.nlm.nih.gov/articles/PMC6401296)); a 2025 children's trial found no advantage ([example](https://pmc.ncbi.nlm.nih.gov/articles/PMC11868676/)). Adaptivity reliably keeps tasks challenging; don't overclaim transfer. | — |
| **Skill ratings** | Puzzle sites rate players and puzzles together (Glicko-style) so difficulty matches skill. A possible v2 approach. | [Lichess on its ratings](https://lichess.org/@/Toadofsky/blog/lichess-ratings-are-not-glicko-2/x1bpwn38) |
| **Limits of brain training** | Gains mostly stay on the trained tasks. | [Simons et al., 2016](https://www.psychologicalscience.org/publications/brain-training.html), [Melby-Lervåg et al., 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4968033) |

### 5.2 Engine rules (v1)

> **Replaced (owner, 2026-12-14):** training levels and the adaptive engine below were removed. Each skill's first standard test of the day scores 0–1,000; the day's score is the best three added up (out of 3,000). See `docs/superpowers/specs/2026-12-14-daily-score-design.md`. The rules below are kept for reference.
1. **Per-drill level.** Each drill has an integer level `L` (1…N) that maps to concrete parameters (sequence length, N-back, number ranges, time limit, etc.). Define these mappings as data, not code, so they're easy to tune.
2. **Starting level from the baseline.** Map each baseline score to the level where the user is expected to score about **80–85%** correct. Example: Chain baseline span 7 → start Chain training at span 6.
3. **Within a drill (trial-by-trial drills):** use a **3-up / 1-down staircase** (3 correct in a row → `L+1`, 1 wrong → `L−1`). It settles at roughly 80% accuracy.
4. **Within a drill (timed or score drills such as Sprint, Word Burst, Snap):** adjust between runs. If the score is ≥ the personal best for this level twice in a row, offer a level up. If accuracy is < 70%, drop one level.
5. **Across sessions:** start each drill at the **last level reached minus 1**, as a warm-up.
6. **Volume (what goes into today's session):**
   - Session length is about 10–15 min, and the user can choose short or normal.
   - Rotate skills so each skill comes up at least every 2 days (spacing).
   - Give extra rounds to the skill with the **smallest gain relative to Day One**, but never more than about 40% of a session.
   - If a skill's accuracy keeps falling over a session, end that drill early (fatigue) instead of pushing.
7. **Progress index per skill:** `(rolling median of the last 5 runs at the standard test settings − Day One) / Day One`, shown as "+X% vs Day One". Reaction time is inverted, since lower is better.
8. **Checkpoint every 4 weeks:** re-run the exact baseline battery. Never adjust baseline-test difficulty.

### 5.3 Things to tune later
- Exact level tables per drill.
- Whether to use a Glicko-style rating per drill instead of staircases (v2).
- Exact session length and volume caps.

---

## 6. Design direction

- **References:** [Human Benchmark](https://humanbenchmark.com/) (one task per screen, instant result), [Monkeytype](https://monkeytype.com/about) (minimal look, personal-best charts), [Lichess Puzzle Storm](https://lichess.org/page/storm) (timed runs, score dashboard). Pattern libraries: [Mobbin progress screens](https://mobbin.com/explore/mobile/screens/progress), [Mobbin charts](https://mobbin.com/explore/mobile/screens/charts).
- **Look and feel:** calm, minimal, focused. A large central task area. Few colours, with colour used to mean something (go/stop, correct/wrong). Fast transitions, nothing in the way.
- **Results screen** after each drill: a big score; "PB" and "vs Day One" deltas; a small sparkline of past runs; one button for "Again" and one for "Next".
- **No dark patterns:** no streak guilt, no loss-aversion notifications, no infinite play loops, no fake urgency. Notifications are opt-in and limited to at most one gentle reminder a day. See [Center for Humane Technology](https://www.humanetech.com/persuasive-technology) and [Designing without dark patterns](https://designersethiques.org/en/topics/persuasive-design/designing-without-dark-patterns/1-introduction).
- **Accessibility:** support colour-blind-safe palettes, adjustable text size, and reduced motion. Reaction drills should note that results depend on the device and its input lag.

---

## 7. Data model (starting point)

```
User            id, created_at, settings (session length, notifications, theme)
Drill           id, skill (memory|thinking|language|reaction|arithmetic), name, level_table
TestResult      id, user_id, kind (baseline|checkpoint), drill_id, raw_score, details_json, taken_at
                 -- baseline rows are immutable
DrillRun        id, user_id, drill_id, session_id, level_start, level_end, score, accuracy,
                 median_rt_ms (nullable), trials_json, started_at, duration_ms
Session         id, user_id, planned_drills_json, started_at, completed_at
SkillState      user_id, drill_id, current_level, personal_best, last_played_at
```

Store **trial-level** data (`trials_json`) from the start: it's needed to tune the engine later.

---

## 8. Open questions for the owner (ask before building)

1. Platform: mobile app (iOS / Android), web app, or both? Which stack?
2. Accounts and sync, or local-only for v1?
3. Which 2–3 drills per skill go in v1? (The full list above is the menu.)
4. Language/content source for Read & Recall and Word Match (licensing).
5. Monetisation (if any). It must not conflict with the no-dark-patterns rule.

---

## 9. Suggested build order

1. Drill framework: one shared "one screen → task → score → result" component + trial logging.
2. One drill per skill (Chain, Pattern, Word Burst, Snap, Sprint).
3. Baseline flow + Day One storage + results profile.
4. Adaptive engine (level tables + staircase + session planner).
5. Progress views ("vs Day One", personal-best history) + 4-week Checkpoint.
6. Remaining drills, polish, accessibility.
