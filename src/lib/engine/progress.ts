import { median, percentChange } from "@/lib/stats";

/**
 * Progress vs Day One: (median of the last 5 standard runs − Day One) / Day One.
 * Inverted when lower is better (reaction time). Null when there is no data or Day One is 0.
 */
export function progressIndex(dayOne: number, standardScores: number[], higherIsBetter: boolean): number | null {
  const m = median(standardScores.slice(-5));
  if (m === null) return null;
  const change = percentChange(dayOne, m);
  if (change === null) return null;
  return higherIsBetter ? change : -change;
}

export interface ResultsSummary {
  /** Best previous score at this level (before this run). */
  pb: number | null;
  isNewPb: boolean;
  /** score − pb (negative is better when lower is better). */
  pbDelta: number | null;
  /** Improvement vs Day One as a fraction (positive = better). */
  vsDayOne: number | null;
}

export function resultsSummary(input: {
  score: number;
  previousScoresAtLevel: number[];
  dayOne: number | null;
  higherIsBetter: boolean;
  comparableToDayOne: boolean;
}): ResultsSummary {
  const { score, previousScoresAtLevel: prev, dayOne, higherIsBetter, comparableToDayOne } = input;
  const pb = prev.length === 0 ? null : higherIsBetter ? Math.max(...prev) : Math.min(...prev);
  const isNewPb = pb !== null && (higherIsBetter ? score > pb : score < pb);
  const pbDelta = pb === null ? null : score - pb;
  let vsDayOne: number | null = null;
  if (comparableToDayOne && dayOne !== null) {
    const change = percentChange(dayOne, score);
    vsDayOne = change === null ? null : higherIsBetter ? change : -change;
  }
  return { pb, isNewPb, pbDelta, vsDayOne };
}
