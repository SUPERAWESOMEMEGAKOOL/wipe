import { DRILLS } from "./registry";
import type { DrillId, DrillMode, DrillResult, TrialRecord } from "./types";

/** Baseline and standard runs use the standard level, practice uses level 1, training uses the given level. */
export function levelForMode(drillId: DrillId, mode: DrillMode, level: number): number {
  if (mode === "baseline" || mode === "standard") return DRILLS[drillId].table.standardLevel;
  if (mode === "practice") return 1;
  return level;
}

export function buildResult(input: {
  drillId: DrillId;
  mode: DrillMode;
  levelStart: number;
  levelEnd: number;
  score: number;
  accuracy: number | null;
  medianRtMs: number | null;
  endedEarly: boolean;
  trials: TrialRecord[];
  startedAtMs: number;
  endedAtMs: number;
}): DrillResult {
  const { startedAtMs, endedAtMs, ...rest } = input;
  return {
    ...rest,
    atStandardSettings: input.mode === "standard" || input.mode === "baseline",
    startedAt: new Date(startedAtMs).toISOString(),
    durationMs: Math.round(endedAtMs - startedAtMs),
  };
}
