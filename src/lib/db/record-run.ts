import type { SupabaseClient } from "@supabase/supabase-js";
import { DRILLS } from "@/lib/drills/registry";
import type { DrillResult } from "@/lib/drills/types";
import { recordDrillRun } from "./queries";

export interface RecordedRun {
  /** Standard scores for the sparkline, oldest first, including this run. */
  history: number[];
}

/**
 * Saves a standard run. sessionId is the day's session when the run counts toward today's score, else null.
 * runId is made once per finished run (newRunId) and reused on every retry, so retrying never saves twice.
 */
export async function recordRun(
  sb: SupabaseClient,
  result: DrillResult,
  sessionId: string | null,
  pastRuns: DrillResult[],
  runId: string,
): Promise<RecordedRun> {
  // The database function still takes the drill's state row; levels are gone, so it holds the standard settings.
  await recordDrillRun(sb, result, sessionId, runId, {
    drillId: result.drillId, currentLevel: DRILLS[result.drillId].table.standardLevel, personalBest: {}, lastPlayedAt: result.startedAt,
  });
  const recent = pastRuns.filter((r) => r.mode === "standard").map((r) => r.score);
  return { history: [...recent, result.score].slice(-20) };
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
