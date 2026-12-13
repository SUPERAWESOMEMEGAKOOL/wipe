import { median, percentChange } from "@/lib/stats";

/**
 * A score compared with Day One, positive = better (so inverted when lower is better).
 * Normally a fraction ("percent": 0.12 = 12% better). When Day One was 0 a percentage cannot be
 * worked out, so it is the plain difference in the drill's own units ("points": +5 in a row).
 */
export type DayOneChange = { kind: "percent" | "points"; value: number };

export function changeVsDayOne(dayOne: number, score: number, higherIsBetter: boolean): DayOneChange {
  const sign = higherIsBetter ? 1 : -1;
  const fraction = percentChange(dayOne, score);
  return fraction === null ? { kind: "points", value: sign * (score - dayOne) } : { kind: "percent", value: sign * fraction };
}

/** Progress vs Day One, for display: the median of the last 5 standard runs compared with Day One. Null with no runs. */
export function progressVsDayOne(dayOne: number, standardScores: number[], higherIsBetter: boolean): DayOneChange | null {
  const m = median(standardScores.slice(-5));
  return m === null ? null : changeVsDayOne(dayOne, m, higherIsBetter);
}

/**
 * Progress index for the planner: (median of the last 5 standard runs − Day One) / Day One, inverted
 * when lower is better. It must be comparable across drills, so it stays a fraction: null when there
 * is no data or Day One is 0 (a plain difference cannot be compared between drills).
 */
export function progressIndex(dayOne: number, standardScores: number[], higherIsBetter: boolean): number | null {
  const change = progressVsDayOne(dayOne, standardScores, higherIsBetter);
  return change?.kind === "percent" ? change.value : null;
}

export interface ResultsSummary {
  /** Best previous score at this level (before this run). */
  pb: number | null;
  isNewPb: boolean;
  /** score − pb (negative is better when lower is better). */
  pbDelta: number | null;
  /** Change vs Day One (positive = better). */
  vsDayOne: DayOneChange | null;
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
  const vsDayOne = comparableToDayOne && dayOne !== null ? changeVsDayOne(dayOne, score, higherIsBetter) : null;
  return { pb, isNewPb, pbDelta, vsDayOne };
}
