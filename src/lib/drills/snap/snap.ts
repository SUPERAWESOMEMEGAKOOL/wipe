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
