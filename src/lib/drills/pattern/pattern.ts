/**
 * Pattern = matrix reasoning with MaRs-IB items (Chierchia et al. 2019, https://osf.io/g96f4/,
 * CC BY-NC 3.0). Images live in public/marsib/<item>/; T1 is always the correct answer.
 * Levels come from the published dimensionality score (a difficulty predictor).
 */
import { createRng, shuffle, type Rng } from "@/lib/random";
import marsib from "./marsib.json";

export interface MarsibItem {
  item: number;
  dimensionality: number;
  percentCorrect: number | null;
  n: number;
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

/** The 4 options in display order (T1 is correct). */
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
  return `/marsib/${item}/${part === "M" ? "M" : `T${part}`}.jpeg`;
}
