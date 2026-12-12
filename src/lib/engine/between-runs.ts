/**
 * Level rule for timed/score drills, applied between runs.
 * - accuracy < 70% → drop one level.
 * - the last two runs at this level each matched or beat the best before them → offer a level up.
 */
export function nextLevelAfterRun(input: {
  level: number;
  maxLevel: number;
  accuracy: number | null;
  /** Chronological scores at this level, including this run. */
  scoresAtLevel: number[];
  higherIsBetter: boolean;
}): { level: number; offerLevelUp: boolean } {
  const { level, maxLevel, accuracy, scoresAtLevel: s, higherIsBetter } = input;
  if (accuracy !== null && accuracy < 0.7) return { level: Math.max(1, level - 1), offerLevelUp: false };

  const atLeastAsGood = (a: number, b: number) => (higherIsBetter ? a >= b : a <= b);
  const best = (xs: number[]) => (higherIsBetter ? Math.max(...xs) : Math.min(...xs));
  const n = s.length;
  const offerLevelUp =
    level < maxLevel &&
    n >= 3 &&
    atLeastAsGood(s[n - 2], best(s.slice(0, n - 2))) &&
    atLeastAsGood(s[n - 1], best(s.slice(0, n - 1)));
  return { level, offerLevelUp };
}
