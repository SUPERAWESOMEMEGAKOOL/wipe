/**
 * The thinking guide, taught on real MaRs-IB puzzles from the training pool (never the baseline or practice
 * ones; the owner's rule is established items only). Option 1 is the right one, as in the Pattern test.
 */
import type { OptionId } from "@/lib/drills/pattern/pattern";

export const FEATURES = ["Colour", "Size", "Shape", "Position", "Nothing"] as const;
export type Feature = (typeof FEATURES)[number];

/** A puzzle and what changes along its rows (or down its columns), worked out by looking at it. */
export interface FeaturePuzzle { item: number; changes: Exclude<Feature, "Nothing">[] }

export const ROW_PUZZLES: FeaturePuzzle[] = [
  { item: 5, changes: ["Colour"] },
  { item: 7, changes: ["Shape"] },
  { item: 25, changes: ["Colour", "Position"] },
];
export const COLUMN_PUZZLES: FeaturePuzzle[] = [
  { item: 68, changes: ["Colour"] },
  { item: 9, changes: ["Position"] },
  { item: 20, changes: ["Shape", "Colour"] },
];
export const PICTURE_ITEMS = [5, 9, 68];
export const RULE_OUT_ITEMS = [25, 20];
export const CLOCK_ITEMS = [23, 19];

/** The 30-second limit of the Pattern test; the nudge to rule out and pick comes after 20. */
export const CLOCK_SECONDS = 30;
export const NUDGE_AFTER_SECONDS = 20;

/** A fixed shuffled order of the options for each puzzle, so the right one is not always first. */
export const OPTION_ORDER: Record<number, OptionId[]> = {
  5: [3, 1, 4, 2], 7: [2, 4, 1, 3], 9: [4, 2, 3, 1], 19: [2, 3, 1, 4], 20: [3, 4, 2, 1],
  23: [1, 3, 4, 2], 25: [4, 1, 2, 3], 68: [2, 1, 3, 4],
};

/** Picking a feature that changes: "no" if it doesn't, "more" if another is still missing, else "complete". */
export function pickFeature(changes: readonly Feature[], chosen: readonly Feature[], f: Feature): "no" | "more" | "complete" {
  if (f === "Nothing" || !changes.includes(f)) return "no";
  const now = new Set([...chosen, f]);
  return changes.every((c) => now.has(c)) ? "complete" : "more";
}
