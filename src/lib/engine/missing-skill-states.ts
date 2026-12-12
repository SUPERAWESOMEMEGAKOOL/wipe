import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";
import { levelFromBaseline } from "./levels";
import type { SkillState } from "./skill-state";

/** Skill states to create: one per drill that has a Day One score but no state yet. */
export function missingSkillStates(
  states: Record<DrillId, SkillState | null>,
  dayOne: Record<DrillId, number | null>,
): SkillState[] {
  return DRILL_ORDER.filter((d) => !states[d] && dayOne[d] !== null).map((d) => ({
    drillId: d,
    currentLevel: levelFromBaseline(d, dayOne[d] as number),
    personalBest: {},
    lastPlayedAt: null,
  }));
}
