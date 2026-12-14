import type { DrillId } from "@/lib/drills/types";

/**
 * The drill's row that the record_drill_run database function (migration 0002) still takes with each run.
 * Training levels are gone: currentLevel is always the drill's standard level.
 */
export interface SkillState {
  drillId: DrillId;
  currentLevel: number;
  personalBest: Record<string, number>;
  lastPlayedAt: string | null;
}
