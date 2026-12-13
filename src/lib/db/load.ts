import type { SupabaseClient } from "@supabase/supabase-js";
import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import { getDrillRuns, getSkillStates, getTestResults } from "./queries";
import type { TestResult } from "./types";

/** Test results plus recent runs of every drill. */
export async function loadHistory(sb: SupabaseClient): Promise<{ results: TestResult[]; runs: Record<DrillId, DrillResult[]> }> {
  const [results, ...runLists] = await Promise.all([getTestResults(sb), ...DRILL_ORDER.map((d) => getDrillRuns(sb, d))]);
  const runs = Object.fromEntries(DRILL_ORDER.map((d, i) => [d, runLists[i]])) as Record<DrillId, DrillResult[]>;
  return { results, runs };
}

/** Everything the Stats page (and the weekly look back) shows: test results, recent runs and levels. */
export async function loadStats(sb: SupabaseClient) {
  const [{ results, runs }, states] = await Promise.all([loadHistory(sb), getSkillStates(sb)]);
  return { results, runs, states };
}
