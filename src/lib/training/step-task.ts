/**
 * A tip made of problems ("rounds"), each worked out in small steps. Only the steps answered so far and the
 * current one are shown; the next appears once the current one is answered. Nothing is scored or saved.
 */
export interface StepPosition {
  round: number;
  /** Steps of the current round answered so far (the current step's index). */
  step: number;
  /** Every step of the current round is answered (shown for a moment before the next round). */
  roundDone: boolean;
  /** Every round is answered. */
  done: boolean;
}

interface Rounds { rounds: readonly { steps: readonly unknown[] }[] }

export const startSteps = (): StepPosition => ({ round: 0, step: 0, roundDone: false, done: false });

/** The current step was answered. */
export function solveStep(tip: Rounds, p: StepPosition): StepPosition {
  if (p.roundDone) return p;
  const step = p.step + 1;
  const roundDone = step >= tip.rounds[p.round].steps.length;
  return { ...p, step, roundDone, done: roundDone && p.round === tip.rounds.length - 1 };
}

/** After a finished round: on to the next one (no change once done). */
export function nextRound(tip: Rounds, p: StepPosition): StepPosition {
  if (!p.roundDone || p.done) return p;
  return { round: p.round + 1, step: 0, roundDone: false, done: false };
}

/** The typed text is exactly the answer (digits only, no leading zero). */
export function isCorrect(typed: string, answer: number): boolean {
  return typed !== "" && typed === String(answer);
}
