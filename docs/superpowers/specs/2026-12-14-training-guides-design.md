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
