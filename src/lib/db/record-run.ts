import type { SupabaseClient } from "@supabase/supabase-js";
import { DRILLS } from "@/lib/drills/registry";
import type { DrillResult } from "@/lib/drills/types";
import { afterRun } from "@/lib/engine/after-run";
import { resultsSummary, type ResultsSummary } from "@/lib/engine/progress";
import type { SkillState } from "@/lib/engine/skill-state";
import { saveDrillRun, upsertSkillState } from "./queries";

export interface RecordedRun {
  state: SkillState;
  offerLevelUp: boolean;
  summary: ResultsSummary;
  /** Scores for the sparkline, oldest first, including this run. */
  history: number[];
}

/** Saves a training or standard run, updates the drill's level, and builds the results summary. */
export async function recordRun(
  sb: SupabaseClient,
  result: DrillResult,
  sessionId: string | null,
  prev: SkillState | null,
  pastRuns: DrillResult[],
  dayOne: number | null,
): Promise<RecordedRun> {
  const same = (r: DrillResult) => r.mode === result.mode && (result.mode === "standard" || r.levelStart === result.levelStart);
  const previous = pastRuns.filter(same).map((r) => r.score);
  const { state, offerLevelUp } = afterRun(prev, result, result.mode === "training" ? previous : []);

  await saveDrillRun(sb, result, sessionId);
  await upsertSkillState(sb, state);

  const summary = resultsSummary({
    score: result.score,
    previousScoresAtLevel: result.mode === "standard" && dayOne !== null ? [dayOne, ...previous] : previous,
    dayOne,
    higherIsBetter: DRILLS[result.drillId].higherIsBetter,
    comparableToDayOne: result.mode === "standard",
  });
  return { state, offerLevelUp, summary, history: [...previous, result.score].slice(-20) };
}
