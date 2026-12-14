import { median } from "@/lib/stats";
import type { DrillMode } from "../types";
import { randInt, type Rng } from "@/lib/random";

export interface SnapTrial {
  rtMs: number | null;
  falseStart: boolean;
}

/** Taps faster than this are anticipations, not reactions. */
export const ANTICIPATION_MS = 100;

export function randomForeperiod(rng: Rng, minMs: number, maxMs: number): number {
  return randInt(rng, minMs, maxMs);
}

export function isValidTrial(t: SnapTrial): boolean {
  return !t.falseStart && t.rtMs !== null && t.rtMs >= ANTICIPATION_MS;
}

export function scoreSnap(trials: SnapTrial[]): {
  medianRtMs: number | null;
  validCount: number;
  falseStarts: number;
  anticipations: number;
} {
  const valid = trials.filter(isValidTrial).map((t) => t.rtMs as number);
  return {
    medianRtMs: median(valid),
    validCount: valid.length,
    falseStarts: trials.filter((t) => t.falseStart).length,
    anticipations: trials.filter((t) => !t.falseStart && t.rtMs !== null && t.rtMs < ANTICIPATION_MS).length,
  };
}

/** Baseline and standard tests need at least this many valid tries to be saved. */
export const MIN_VALID_FOR_TEST = 5;
/** A run stops after this many tries per target try, to avoid an endless loop. */
export const MAX_TRIES_FACTOR = 3;

/**
 * What to do after a try: keep going, finish and save, or start the run again
 * (when the cap is reached without enough valid tries to give a real score).
 */
export function snapRunOutcome(trials: SnapTrial[], target: number, mode: DrillMode): "continue" | "finish" | "restart" {
  const valid = trials.filter(isValidTrial).length;
  if (valid >= target) return "finish";
  if (trials.length < target * MAX_TRIES_FACTOR) return "continue";
  const minimum = mode === "baseline" || mode === "standard" ? Math.min(MIN_VALID_FOR_TEST, target) : 1;
  return valid >= minimum ? "finish" : "restart";
}

/** Valid tries out of all tries: false starts and anticipations count as misses. Null when there are no tries. */
export function snapAccuracy(trials: SnapTrial[]): number | null {
  if (trials.length === 0) return null;
  return trials.filter(isValidTrial).length / trials.length;
}

type Raf = (cb: (t: number) => void) => number;

/**
 * Calls back when a change made now (green) has reached the screen: two animation frames later.
 * The first frame is the one that paints the change; the start of the next one is about when it is
 * shown. Call it right after the change is in the DOM. The time given is on the same clock as
 * performance.now() and event.timeStamp. Returns a function that cancels the measurement.
 */
export function onShown(raf: Raf, cancel: (id: number) => void, cb: (t: number) => void): () => void {
  let id = raf(() => { id = raf(cb); });
  return () => cancel(id);
}

/**
 * Press time minus the time green was shown, in whole ms. A press before green was measured
 * (goAt null) or before it (negative) gives 0: an anticipation, so the try is repeated.
 */
export function reactionTimeMs(goAt: number | null, pressAt: number): number {
  if (goAt === null) return 0;
  return Math.max(0, Math.round(pressAt - goAt));
}

/**
 * True for a press that counts: a left click, a touch or a pen. Right and middle clicks, and Ctrl-click
 * (a right click on a Mac), do not start or answer a try.
 */
export function isPrimaryPress(e: { button: number; ctrlKey: boolean }): boolean {
  return e.button === 0 && !e.ctrlKey;
}

/** The daily test adds this much to the time for each early tap (on red, or a guess under 100 ms). */
export const EARLY_TAP_PENALTY_MS = 50;

/**
 * The test's score in ms (lower is better): the median of the valid tries. In the daily test each early tap
 * adds EARLY_TAP_PENALTY_MS, so guessing the moment doesn't pay. Baseline and checkpoints keep the plain
 * median, so they stay comparable with Day One. Null when there is no valid try.
 */
export function snapTestScore(trials: SnapTrial[], mode: DrillMode): number | null {
  const s = scoreSnap(trials);
  if (s.medianRtMs === null) return null;
  const early = mode === "standard" ? s.falseStarts + s.anticipations : 0;
  return s.medianRtMs + early * EARLY_TAP_PENALTY_MS;
}
