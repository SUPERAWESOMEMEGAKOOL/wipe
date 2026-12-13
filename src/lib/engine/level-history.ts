/**
 * What the PB and level-up rules need to know about the earlier runs at one level, however many there are.
 * The database answers this directly (getLevelHistory), so no rule depends on how many runs a page loaded.
 */
export interface LevelHistory {
  /** Number of earlier runs. */
  count: number;
  /** Score of the most recent earlier run. */
  last: number | null;
  /** Best score of the runs before that one. */
  bestBeforeLast: number | null;
}

const better = (a: number, b: number, higherIsBetter: boolean) => (higherIsBetter ? a > b : a < b);

/** The summary of a full list of earlier scores (oldest first). */
export function summarizeLevelHistory(scores: number[], higherIsBetter: boolean): LevelHistory {
  const before = scores.slice(0, -1);
  return {
    count: scores.length,
    last: scores.length ? scores[scores.length - 1] : null,
    bestBeforeLast: before.length ? before.reduce((a, b) => (better(b, a, higherIsBetter) ? b : a)) : null,
  };
}

/**
 * A short score list (0–2 items) that gives the PB and level-up rules the same answers as the full
 * history: the best before the last run, then the last run. The rules only ever look at those two.
 */
export function levelScoresFor(h: LevelHistory): number[] {
  if (h.count === 0 || h.last === null) return [];
  if (h.count === 1 || h.bestBeforeLast === null) return [h.last];
  return [h.bestBeforeLast, h.last];
}
