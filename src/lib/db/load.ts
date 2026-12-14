import type { SupabaseClient } from "@supabase/supabase-js";
import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import { countRunsSince, getDrillRuns, getStandardRuns, getTestResults } from "./queries";
import { getDailyHistory } from "./day";
import type { TestResult } from "./types";

export interface History {
  results: TestResult[];
  /** The last 50 runs of each drill, oldest first (for charts and today's rounds). */
  runs: Record<DrillId, DrillResult[]>;
  /** Every standard-settings run of each drill, oldest first (for progress, bests and the planner). */
  standard: Record<DrillId, DrillResult[]>;
}

/** Test results, recent runs of every drill, and all standard-settings runs. */
export async function loadHistory(sb: SupabaseClient): Promise<History> {
  const [results, standard, ...runLists] = await Promise.all([
    getTestResults(sb), getStandardRuns(sb), ...DRILL_ORDER.map((d) => getDrillRuns(sb, d)),
  ]);
  const runs = Object.fromEntries(DRILL_ORDER.map((d, i) => [d, runLists[i]])) as Record<DrillId, DrillResult[]>;
  return { results, runs, standard };
}

/** Everything the Stats page (and the weekly look back) shows, with every day's score. */
export async function loadStats(sb: SupabaseClient) {
  const now = new Date();
  const [history, daily, roundsThisWeek] = await Promise.all([
    loadHistory(sb), getDailyHistory(sb), countRunsSince(sb, new Date(now.getTime() - 7 * 86_400_000)),
  ]);
  return { ...history, daily, roundsThisWeek };
}
