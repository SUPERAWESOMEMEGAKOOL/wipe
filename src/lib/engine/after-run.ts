import { DRILLS, maxLevel } from "@/lib/drills/registry";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import { nextLevelAfterRun } from "./between-runs";
import { sessionStartLevel } from "./levels";
import { applyRunToSkillState, type SkillState } from "./skill-state";

/**
 * New skill state after a saved run.
 * - Standard tests only update the last played time (they use fixed settings).
 * - Timed drills: the between-runs rule (drop a level under 70% accuracy, offer a level up after two PBs).
 * - Staircase drills: keep the level the staircase reached.
 */
export function afterRun(
  prev: SkillState | null,
  result: DrillResult,
  /** Earlier training scores at result.levelStart, oldest first. */
  previousScoresAtLevel: number[],
): { state: SkillState; offerLevelUp: boolean } {
  if (result.mode === "standard") {
    const base = prev ?? { drillId: result.drillId, currentLevel: 1, personalBest: {}, lastPlayedAt: null };
    return { state: { ...base, lastPlayedAt: result.startedAt }, offerLevelUp: false };
  }
  const def = DRILLS[result.drillId];
  if (def.kind === "timed") {
    const next = nextLevelAfterRun({
      level: result.levelStart, maxLevel: maxLevel(result.drillId), accuracy: result.accuracy,
      scoresAtLevel: [...previousScoresAtLevel, result.score], higherIsBetter: def.higherIsBetter,
    });
    return { state: applyRunToSkillState(prev, { ...result, levelEnd: next.level }), offerLevelUp: next.offerLevelUp };
  }
  return { state: applyRunToSkillState(prev, result), offerLevelUp: false };
}

/**
 * Training level to start a drill at. Staircase drills warm up one level lower on the first
 * round of a session (they climb back within the run). Timed drills start at their level,
 * because they only change level between runs.
 */
export function startLevelFor(drillId: DrillId, state: SkillState | null, firstRoundToday: boolean): number {
  const current = state?.currentLevel ?? 1;
  if (DRILLS[drillId].kind === "staircase" && firstRoundToday) return sessionStartLevel(current, current);
  return current;
}
