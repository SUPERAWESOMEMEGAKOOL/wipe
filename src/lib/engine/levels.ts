import { DRILLS } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";

/** Starting training level from a baseline score (aims for ~80–85% accuracy). */
export function levelFromBaseline(drillId: DrillId, baselineScore: number): number {
  if (drillId === "snap") return 1;
  let level = 1;
  for (const step of DRILLS[drillId].table.startFromBaseline) {
    if (step.atLeast <= baselineScore) level = step.level;
  }
  return level;
}

/** Warm-up rule: start each session one level below the last level reached. */
export function sessionStartLevel(lastLevelReached: number | null, fromBaseline: number): number {
  if (lastLevelReached === null) return fromBaseline;
  return Math.max(1, lastLevelReached - 1);
}
