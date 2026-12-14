# Daily score (replaces training levels)

Approved by the owner on 2026-12-14.

## Intent

Remove training levels from the app. Each day, every skill the user plays gives a score from 0 to 1,000. The day's score is the user's best three skills added up, out of 3,000. The user gets one number a day that rewards their strongest skills without having to play all six.

## Goals

- **Daily test:** each skill's daily run is its standard test, at fixed settings, so scores can be compared from one day to the next.
- **Points:** the raw result is turned into points out of 1,000 by a curve per skill. An average adult gets about 500, and the curve flattens toward the top.
- **First reveal:** after the third skill of the day, a full-screen card appears over a greyed-out page. It shows the day's score (best 3 of the skills played) and the three skills that count. It has two buttons: **Use this score** and **Play more skills**.
- **Later reveals:** after the 4th and 5th skill the card comes back. It shows the new score and how much it went up, if it did.
- **Final reveal:** after the 6th skill the card says **Final score** and has a single **Done** button.
- **Use this score:** locks in the day's score. Any skill played after that on the same day is practice: it is saved, but it doesn't change the score.
- **First try counts:** only the first run of each skill on a day counts. Replaying a skill the same day is practice.
- **Home:** shows "Today · n of 3" before the first reveal, then the day's score, for example "1,840 / 3,000".
- **Statistics:** a chart of daily scores over time.

## Non-goals and anti-goals

- No streaks, no guilt and no fake urgency. Missing a day costs nothing.
- No "brain score" claims. The number is "your Wipe score for today", nothing more.
- Day One, baseline and checkpoint tests stay as they are, and their results are never overwritten.

## Removed

- The "Training level" card and the level steps on the skill pages and in Statistics.
- The adaptive engine: the staircase, between-run level changes, fatigue stop, session planner and level history.
- The Today page's planned session. Today becomes a list of six skills, each with its standard test.

Level tables stay only as the source of each drill's standard settings (`standardLevel`).

## Fresh content for daily tests

- **Pattern:** the daily test uses 12 MaRs-IB items, 2 per difficulty level, drawn from items that are not in the baseline set and not the practice item. The draw is seeded by the date, so the whole day uses the same set. These are still the real, openly licensed MaRs-IB items: nothing is self-made. Sets repeat over time, because the pool has about 11 items per level.
- **Word Burst:** the daily letter rotates through the tier-1 letters except P (S, C, B, T, M), chosen by the date. P stays the baseline and checkpoint letter.
- **Unchanged:** Chain, Snap and Sprint are already random. Typing keeps its own word source.
- **Baseline and checkpoints:** keep their fixed sets.

## Storage (no database migration)

- **The day:** one row in `sessions` per user per local day. `planned_drills` is `[]`, and `completed_at` is set when the user picks **Use this score** or finishes the sixth skill.
- **Daily runs:** saved with `mode: "standard"` and that day's `session_id`. Practice runs after the lock, and replays, are saved without a session.
- **The day's score:** worked out from the runs; it isn't stored as its own number. For each drill, take the first standard run in that day's session, turn it into points, and add up the best three.
- **`record_drill_run`:** still needs a `state` argument. Pass the drill's `standardLevel` as `current_level`.

## Score curves (points out of 1,000)

Each curve is a set of anchor points joined by straight lines and clamped to 0–1,000. The anchors come from published or community norms, as listed below. They are estimates, to be tuned once there is real user data.

| Skill (drill) | Raw score | Anchors (raw → points) | Basis |
|---|---|---|---|
| Reaction (Snap) | median ms, lower is better | 600→0, 450→150, 350→330, 275→500, 225→700, 190→850, 160→950, 140→1000 | Human Benchmark's average is about 273 ms |
| Memory (Chain) | longest sequence | 0→0, 4→200, 7→400, 9→500, 12→700, 15→850, 20→1000 | a sequence-memory grid; the average is roughly 8–10 |
| Thinking (Pattern) | correct out of 12 | 0→0, 4→250, 7→500, 9→700, 11→900, 12→1000 | MaRs-IB adults average about 60% |
| Language (Word Burst) | valid words in 60 s | 0→0, 6→250, 12→500, 18→700, 25→900, 30→1000 | spoken letter fluency is about 14 per letter; typing is slower |
| Arithmetic (Sprint) | correct in 120 s | 0→0, 10→150, 25→350, 40→500, 55→700, 70→850, 90→1000 | Zetamac community bands: 45–55 is a baseline, 70+ is strong |
| Typing (Keys) | WPM | 0→0, 20→150, 40→400, 52→500, 70→700, 90→850, 120→1000 | Dhakal et al. (2018): an average of 52 WPM, 120 at the top |

## Left to the builder

- Copy and layout details of the reveal card, the Today list and the Statistics chart, within the existing visual style (calm, Okabe–Ito colours, reduced motion respected).
- Removing dead code and tests for the removed engine parts.
