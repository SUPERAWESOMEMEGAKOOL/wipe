import { median } from "@/lib/stats";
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
