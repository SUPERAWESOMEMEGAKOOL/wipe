import type { SupabaseClient } from "@supabase/supabase-js";
import { DRILLS } from "@/lib/drills/registry";
import type { DrillResult } from "@/lib/drills/types";
import { afterRun } from "@/lib/engine/after-run";
import { resultsSummary, type ResultsSummary } from "@/lib/engine/progress";
import type { SkillState } from "@/lib/engine/skill-state";
import { levelScoresFor } from "@/lib/engine/level-history";
import { getLevelHistory, recordDrillRun } from "./queries";

export interface RecordedRun {
  state: SkillState;
  offerLevelUp: boolean;
  summary: ResultsSummary;
  /** Scores for the sparkline, oldest first, including this run. */
  history: number[];
}

/**
 * Saves a training or standard run, updates the drill's level, and builds the results summary.
 * runId is made once per finished run (newRunId) and reused on every retry, so retrying never saves twice.
 */
export async function recordRun(
  sb: SupabaseClient,
  result: DrillResult,
  sessionId: string | null,
  prev: SkillState | null,
  pastRuns: DrillResult[],
  dayOne: number | null,
  runId: string,
): Promise<RecordedRun> {
  const higherIsBetter = DRILLS[result.drillId].higherIsBetter;
  // PB and level-up look at every earlier run (training: at this level; standard: all standard tests).
  const earlier = levelScoresFor(await getLevelHistory(sb, {
    drillId: result.drillId, mode: result.mode, level: result.mode === "standard" ? null : result.levelStart,
    higherIsBetter, excludeRunId: runId,
  }));
  const { state, offerLevelUp } = afterRun(prev, result, result.mode === "training" ? earlier : []);

  // The run and the new level are saved in one transaction: both or neither.
  await recordDrillRun(sb, result, sessionId, runId, state);

  const summary = resultsSummary({
    score: result.score,
    // Day One is an earlier standard score, so it counts for the standard PB (it is never shown as a comparison).
    previousScoresAtLevel: result.mode === "standard" && dayOne !== null ? [dayOne, ...earlier] : earlier,
    higherIsBetter,
  });
  // The sparkline only shows recent runs, so the runs the page loaded are enough.
  const same = (r: DrillResult) => r.mode === result.mode && (result.mode === "standard" || r.levelStart === result.levelStart);
  const recent = pastRuns.filter(same).map((r) => r.score);
  return { state, offerLevelUp, summary, history: [...recent, result.score].slice(-20) };
}

/**
 * A new id (UUID v4) for a finished run. Keep it with the result until the run is saved.
 * crypto.randomUUID only exists on https and localhost, so plain-http use (e.g. a phone on the
 * local network) falls back to getRandomValues, which works everywhere.
 */
export function newRunId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
