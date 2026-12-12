import { DRILLS } from "@/lib/drills/registry";
import type { DrillId, DrillResult } from "@/lib/drills/types";

export interface SkillState {
  drillId: DrillId;
  currentLevel: number;
  /** Best score per level, keyed by level as a string. */
  personalBest: Record<string, number>;
  lastPlayedAt: string | null;
}

/**
 * Updates a drill's state after a training or standard run.
 * Callers must not pass practice or baseline runs.
 */
export function applyRunToSkillState(prev: SkillState | null, result: DrillResult): SkillState {
  const higher = DRILLS[result.drillId].higherIsBetter;
  const key = String(result.levelStart);
  const personalBest = { ...(prev?.personalBest ?? {}) };
  const old = personalBest[key];
  if (old === undefined || (higher ? result.score > old : result.score < old)) personalBest[key] = result.score;
  return {
    drillId: result.drillId,
    currentLevel: result.levelEnd,
    personalBest,
    lastPlayedAt: result.startedAt,
  };
}
