/** End a trial-by-trial drill early when the last 3 trials were wrong at or below the starting level. */
export function shouldEndEarly(trials: { correct: boolean | null; level: number }[], startLevel: number): boolean {
  if (trials.length < 3) return false;
  return trials.slice(-3).every((t) => t.correct === false && t.level <= startLevel);
}
