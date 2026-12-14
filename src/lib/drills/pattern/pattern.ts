/**
 * Pattern = matrix reasoning with MaRs-IB items (Chierchia et al. 2019, https://osf.io/g96f4/,
 * CC BY-NC 3.0). Images live in public/marsib/<item>/: M.jpeg is the matrix, and the 4 options have opaque
 * names (listed in marsib.json as `options`, in MaRs-IB order T1–T4), so the page never shows which one is
 * correct. Option 1 (MaRs-IB's T1) is always the correct answer.
 * Levels come from the published dimensionality score (a difficulty predictor).
 */
import { createRng, pick, shuffle, type Rng } from "@/lib/random";
import { stepStaircase, type StaircaseState } from "@/lib/engine/staircase";
import marsib from "./marsib.json";

export interface MarsibItem {
  item: number;
  dimensionality: number;
  percentCorrect: number | null;
  n: number;
  /** Image names of options 1–4 (MaRs-IB T1–T4). */
  options: string[];
}
export type OptionId = 1 | 2 | 3 | 4;
export type PatternParams = { options: number };

export const MARSIB_ITEMS: MarsibItem[] = marsib as MarsibItem[];
export const MARSIB_LEVELS = 6;
export const CORRECT_OPTION: OptionId = 1;
/** MaRs-IB procedure: at most 30 seconds per item. */
export const SECONDS_PER_ITEM = 30;

const byItem = new Map(MARSIB_ITEMS.map((it) => [it.item, it]));

/** Level 1–6: dimensionality 1–5 map directly, 6–8 are grouped as level 6. */
export function levelOf(item: number): number {
  const it = byItem.get(item);
  if (!it) throw new Error(`Unknown MaRs-IB item ${item}`);
  return Math.min(it.dimensionality, MARSIB_LEVELS);
}

const itemsAtLevel = (level: number) => MARSIB_ITEMS.filter((it) => levelOf(it.item) === level).map((it) => it.item).sort((a, b) => a - b);

/** Fixed test set: the 2 lowest-numbered (best-normed) items of each level, easy to hard. */
export const BASELINE_ITEMS: number[] = Array.from({ length: MARSIB_LEVELS }, (_, i) => itemsAtLevel(i + 1).slice(0, 2)).flat();
/** Practice: the first level-1 item that is not in the test set. */
export const PRACTICE_ITEM: number = itemsAtLevel(1).find((i) => !BASELINE_ITEMS.includes(i)) as number;

/** Items for training at a level (never test or practice items, so training does not inflate "vs Day One"). */
export function trainingPool(level: number): number[] {
  return itemsAtLevel(level).filter((i) => !BASELINE_ITEMS.includes(i) && i !== PRACTICE_ITEM);
}

/** The 4 options in display order (option 1 is correct). */
export function optionOrder(rng: Rng): OptionId[] {
  return shuffle(rng, [1, 2, 3, 4] as OptionId[]);
}

export const BASELINE_SEED = 20261213;

/** The test set with a fixed option order, identical for every user and every checkpoint. */
export function baselineSet(): { item: number; order: OptionId[] }[] {
  const rng = createRng(BASELINE_SEED);
  return BASELINE_ITEMS.map((item) => ({ item, order: optionOrder(rng) }));
}

export function imageUrl(item: number, part: "M" | OptionId): string {
  if (part === "M") return `/marsib/${item}/M.jpeg`;
  const it = byItem.get(item);
  if (!it) throw new Error(`Unknown MaRs-IB item ${item}`);
  return `/marsib/${item}/${it.options[part - 1]}.jpeg`;
}

/** All images of an item: the matrix, then options 1–4. */
export function itemImageUrls(item: number): string[] {
  return [imageUrl(item, "M"), ...([1, 2, 3, 4] as const).map((o) => imageUrl(item, o))];
}

/** An item as shown: which puzzle, and its options in display order. */
export type Shown = { item: number; order: OptionId[] };

/**
 * A training item at this level that was not shown yet in this run. Some levels have few items (level 5
 * has 6), so a long run can run out: then the item shown longest ago comes back, never the one just shown.
 * Only published MaRs-IB items are used, so the pool cannot be made bigger. `used` is in the order shown.
 */
export function nextTrainingItem(rng: Rng, level: number, used: number[]): Shown {
  const pool = trainingPool(level);
  const fresh = pool.filter((i) => !used.includes(i));
  const lastShown = (i: number) => used.lastIndexOf(i);
  const item = fresh.length ? pick(rng, fresh) : pool.reduce((a, b) => (lastShown(b) < lastShown(a) ? b : a));
  return { item, order: optionOrder(rng) };
}

/**
 * Training: the next item after a right and after a wrong answer, picked before the user answers,
 * so both can be preloaded and the next puzzle appears without waiting.
 */
export function nextCandidates(rng: Rng, stair: StaircaseState, used: number[]): Record<"correct" | "wrong", { stair: StaircaseState; shown: Shown }> {
  const after = (correct: boolean) => {
    const next = stepStaircase(stair, correct);
    return { stair: next, shown: nextTrainingItem(rng, next.level, used) };
  };
  return { correct: after(true), wrong: after(false) };
}

/**
 * The daily test: 12 items, 2 per level easy to hard, drawn from the training pool (real MaRs-IB items,
 * never the test set or the practice item), seeded by the day (dayKey) so the whole day gets the same set.
 */
export function dailySet(day: number): { item: number; order: OptionId[] }[] {
  const rng = createRng(day);
  return Array.from({ length: MARSIB_LEVELS }, (_, i) => shuffle(rng, trainingPool(i + 1)).slice(0, 2))
    .flat()
    .map((item) => ({ item, order: optionOrder(rng) }));
}
