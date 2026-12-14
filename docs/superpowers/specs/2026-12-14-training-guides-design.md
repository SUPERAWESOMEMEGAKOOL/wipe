# Wipe — Training guides

Date: 2026-12-14 · Status: approved by owner (2026-12-14)

## Intent
Training should be **extra help that goes alongside the tests**, not a second test. For each skill the user gets short, practical guidance on how to get better: typing form, mental-maths methods, memory techniques, approaches for matrix puzzles, and so on. Then they use it in their next standard test.

## Owner decisions
1. **Menu:** a "Training" item between Statistics and Settings, in both the left menu on the front page and the three-line menu.
2. **Clicking it scrolls the front page down** to a second section below the brain, headed **Training**. There is no intro line under the heading (the owner said no).
3. That section has **six boxes, one per skill**, in the front page's skill order: thinking, reaction, memory, arithmetic, language, typing.
4. **Each box opens that skill's training page**, which has tips and guides.
5. **The same tips for everyone** in v1. Picking tips from each person's results may come later.
6. (Earlier today) The skill pages show only **Standard test**. Train and Practice are hidden for now.

## Approaches
- **Static guides as data in the repo (chosen).** The lessons are typed data (`src/lib/training/`) shown by one shared page. No database or migration is needed, and the content is easy to edit or tailor later.
- Lessons stored in Supabase: not needed until lessons are tailored to each person or edited without a deploy.
- Interactive exercises on each page: these would turn training into a second test, which the owner ruled out.

## Design
- **Front page:** it can now scroll. The first screen stays exactly as it is now (brain, menu, stars). Below it is `<section id="training">`, which has the heading "Training" and a grid of 6 boxes. Each box shows the skill name and a one-line teaser. The menu item links to `/#training`. On the front page this scrolls smoothly, or jumps instead when reduced motion is on. From other pages it opens the front page at that section.
- **Skill page `/training/[skill]`:** uses the shared `Page` layout, with the label "Training" and the skill name as the title. It shows 3–5 lessons. Each has a title, a few short paragraphs, an optional worked example, and an optional source line. At the bottom: a "Try it in a standard test" link to that skill's drill page, and Back.
- **Content rules:** use only well-known techniques with evidence behind them (in the spirit of the owner's "established tests only" rule). Name the source where there is one. Make no claims about curing, fixing or changing the brain. Talk about getting better at what Wipe tests.
- Shown to signed-out visitors too (the content is general). Nothing is saved.

## Non-goals
No tracking of which lessons were read, no quizzes, no streaks, and no per-user tailoring in v1.

## Left to the builder
The exact wording of the lessons, the box styling (it should match the existing white-and-grey cards), and the mobile layout (2 columns on narrow screens, 3 on wide).

## Later change: visual, guided guides (owner, 2026-12-14)
The owner found text cards unappealing and asked for visuals and interactive lessons. Decided with mockups:
- **One tip at a time**, on a large card with **← → arrows** (also the arrow keys, Enter once a tip is done, or a swipe on phones), dots underneath, and a fade between tips (none with reduced motion).
- **Each tip is a short task to type.** The next key glows on a drawn keyboard in its finger's colour, and the finger's name lights up. → unlocks only when the task is done; ← is always open; finished tips stay unlocked. Nothing is scored or saved.
- **Typing first** (built). Its tips: home position (asdf / jkl; / asdf jkl;); same finger, same key (reach and return drills, then a phrase); eyes on the screen (keyboard blurred out); accuracy first (wrong keys stay orange until Backspace); sit relaxed (good vs bent posture drawings, then type "ready").
- Finger colours: Okabe–Ito (colour-blind-safe), always paired with the finger's name.
- Sources sit behind a small "Sources" toggle under the guide. After the last tip: "Try it in a standard test".
- The other five skills keep their text pages until their visuals are designed, one skill at a time, in the same style.
- Built as React + SVG/CSS (no new dependencies). No filmed video.

## Arithmetic guide (owner, 2026-12-14)
Same tip-by-tip format. Each tip teaches one method on three problems (five table pairs for the last), worked out in small steps:
- Add the tens, then the ones (base-ten blocks); round up, then take back (number line); subtract by counting up (number line hops); split to multiply (area grid in blue and orange parts); know the tables both ways (12 × 12 grid that fills in).
- **Only the steps answered so far and the current one show.** The next step appears once the current one is answered (owner: "first make the user submit the answer to 40 plus 30, and then 7 plus 8 shows up").
- A correct answer moves on by itself (no Enter, like Sprint). Timing, tuned with the owner: about 0.22 s beat (box turns green) before the next step slides in; a finished problem holds about 0.65 s, then fades to the next. Reduced motion: no slides or fades.

## Memory guide (owner, 2026-12-14)
Same tip-by-tip format, built on the Chain test's 3×3 grid at its speed (500 ms per tile, 250 ms apart):
- See the shape (a line draws the shape after the sequence, then fades); chunk it (groups of three, each its own colour, with a pause between); give the tiles numbers (1–9 like a phone keypad; the digits build up as the tiles play and hide before the user's turn).
- The user repeats each sequence by tapping tiles or pressing 1–9. A miss shows "Not quite. Watch again." and replays the round; nothing is scored.
- Build a memory palace: five drawn objects (not emoji, so they look the same everywhere) are left one per room along a route, each with a short story; then the user walks the route again and picks what was in each room. A wrong pick just shakes.

## Thinking guide (owner, 2026-12-14)
Owner chose **real MaRs-IB puzzles** over self-drawn teaching puzzles (keeps the "established items only" rule). Only training-pool items are used, never the baseline or practice ones (a test checks this). Because each puzzle is one flat image, highlights work on whole rows, columns and cells, not on single features.
- Read the rows / then the columns: a frame sweeps rows (or columns) while the others dim; the user picks every feature that changes (Colour, Size, Shape, Position, or Nothing). What changes in each puzzle was worked out by looking at it: rows 5 colour, 7 shape, 25 colour + position; columns 68 colour, 9 position, 20 shape + colour.
- Picture the answer first (the gap pulses; "I've pictured it"; then find it); rule out, then choose (cross out the three that break a rule); mind the clock (the test's 30 s, a nudge after 20 s, then the answer is shown either way).
- The MaRs-IB credit (CC BY-NC 3.0) is listed under Sources.

## Reaction guide (owner, 2026-12-14)
Same tip-by-tip format, each tip a small Snap in a box (red for a random 1–4 s, then green; Snap's rules: a press on red, or under 100 ms, does not count and the try repeats). Times show only on the tip; nothing is saved.
- Be ready before the change: 3 tries from the lap, 3 with a finger resting, then the two medians as bars.
- React, don't guess: 5 tries; a strip marks each random wait.
- Your first tries are slower: 8 tries as bars (first two in orange), then the first two against the rest.
- A fourth tip on device delay was mocked up and **removed by the owner**.

## Language guide

Four tips, Word Burst-style: words send themselves (autoSubmitDecision; a word that could still grow goes after a 450 ms pause), nothing turns red while typing; anything else is marked wrong only when sent with Space or Enter, with a short reason under the box (as in Word Burst since 2026-12-14). Never the baseline letter P. Nothing is scored or saved.

1. **Go through the second letter** (S): a tree with S in the middle and branches sa–, se–, sh–, st–, sp–. One branch lights at a time; a word starting with it fills it.
2. **Cluster, then switch** (T): 8 words gather in bubbles by their first two letters. A bar fills while idle; after 4 s, "Stuck? Switch: try tr…" names a group not used yet. Repeats (any form) are refused.
3. **New words, not new forms** (C): a demo (cat, then cats and catted join it), then 4 different words; a form of a word already found joins its bubble with no new point.
4. **Short words count too** (M): mud and marshmallow race at the same typing speed and both get +1; then 5 words of 4 letters or fewer.
