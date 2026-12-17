import type { SupabaseClient } from "@supabase/supabase-js";
import { isDrillId } from "@/lib/drills/registry";
import { dayScore } from "@/lib/engine/daily-score";
import { EMPTY_DAY, isDailySession, type DayState } from "@/lib/engine/day";

/**
 * The day's score lives in the existing tables (no migration): one `sessions` row per day with
 * planned_drills = { kind: "daily" }, completed_at set once the score is locked; the runs that count carry
 * its session_id.
 */


type SessionRow = {
  id: string; planned_drills: unknown; started_at: string; completed_at: string | null;
  drill_runs: { drill_id: string; score: number | string; started_at: string }[];
};

/** Runs that count, oldest first (the database returns nested rows in no set order). */
function countedRuns(rows: SessionRow["drill_runs"]): DayState["runs"] {
  return [...rows]
    .sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at))
    .flatMap((r) => (isDrillId(r.drill_id) ? [{ drillId: r.drill_id, score: Number(r.score) }] : []));
}

const SELECT = "id, planned_drills, started_at, completed_at, drill_runs(drill_id, score, started_at)";

/** Today's session (started at or after `since`, local midnight) and the runs that count. */
export async function getDay(sb: SupabaseClient, since: Date): Promise<DayState> {
  const { data, error } = await sb
    .from("sessions")
    .select(SELECT)
    .eq("planned_drills->>kind", "daily")
    .gte("started_at", since.toISOString())
    .order("started_at", { ascending: false });
  if (error) throw new Error(`Could not load today's score: ${error.message}`);
  const row = (data as SessionRow[]).find((s) => isDailySession(s.planned_drills));
  return row ? { sessionId: row.id, locked: row.completed_at !== null, runs: countedRuns(row.drill_runs) } : EMPTY_DAY;
}

/** The day's session id, made on the first test of the day. */
export async function ensureDaySession(sb: SupabaseClient, day: DayState): Promise<string> {
  if (day.sessionId) return day.sessionId;
  const { data, error } = await sb.from("sessions").insert({ planned_drills: { kind: "daily" } }).select("id").single();
  if (error) throw new Error(`Could not start today's score: ${error.message}`);
  return data.id as string;
}

/** "Use this score" (or the sixth skill): the day's score is final; later tests that day are practice. */
export async function lockDay(sb: SupabaseClient, sessionId: string): Promise<void> {
  const { error } = await sb.from("sessions").update({ completed_at: new Date().toISOString() }).eq("id", sessionId);
  if (error) throw new Error(`Could not save today's score: ${error.message}`);
}

/** Every day's score, oldest first (days with at least one counted test). */
export async function getDailyHistory(sb: SupabaseClient): Promise<{ day: string; total: number; skills: number }[]> {
  // Only day sessions (old training sessions held a plan), so the list stays one row per day played.
  const { data, error } = await sb.from("sessions").select(SELECT).eq("planned_drills->>kind", "daily").order("started_at", { ascending: true });
  if (error) throw new Error(`Could not load your daily scores: ${error.message}`);
  return (data as SessionRow[])
    .filter((s) => isDailySession(s.planned_drills))
    .map((s) => ({ day: s.started_at, score: dayScore(countedRuns(s.drill_runs)) }))
    // A day whose only runs were of a removed drill (Pattern) has nothing left to show.
    .filter((d) => d.score.all.length > 0)
    .map((d) => ({ day: d.day, total: d.score.total, skills: d.score.all.length }));
}
