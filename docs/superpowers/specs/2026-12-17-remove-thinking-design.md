# Remove the Thinking skill (Pattern) — design

Owner decision, 2026-12-17: remove the Thinking skill entirely. Wipe goes from six skills to five
(memory, reaction, arithmetic, language, typing).

## Why
The owner no longer wants pattern recognition in Wipe. Pattern was Thinking's only drill, so the skill goes with it.

## Goals
- No Thinking bubble on the brain, no Thinking in the Training section, no `/training/thinking` or `/drills/pattern` page.
- Baseline, checkpoints, Stats, weekly look back, daily score and the brain fill cover the five remaining skills.
- Copy that says "six skills" says "five"; README and CLAUDE.md record the removal.
- Pattern code, the MaRs-IB images (`public/marsib/`), its import script and the `npm run marsib` script are deleted.

## Non-goals / anti-goals
- No database change. Saved Pattern rows (baseline, checkpoints, runs) stay untouched: Day One is never overwritten,
  and Pattern could come back. The `drill_id` check constraints keep allowing `'pattern'`.
- Saved Pattern rows must never crash a page or count toward anything: the app ignores drill ids it no longer knows.

## Approaches
1. **Delete Thinking and Pattern from the code; ignore old rows when loading (chosen).** Smallest app, one source of truth.
2. Hide Thinking behind a flag. Keeps dead code and images shipped; rejected (owner asked to remove it).
3. Also delete saved Pattern rows in the database. Breaks the "Day One is never overwritten" rule; rejected.

## Effects worth knowing
- Someone partway through the baseline who has not done Pattern no longer needs it; with the other five done, the baseline is complete.
- A checkpoint in progress needs only the five remaining skills.
- The daily score is still the best three skills, out of 3,000; the day is "final" after five skills.
- Today's brain fills one fifth per drill.

## Left to the builder
- The brain's empty top-left bubble spot stays empty (owner can ask for a new layout).
