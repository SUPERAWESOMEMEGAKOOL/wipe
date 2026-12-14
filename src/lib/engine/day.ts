import type { DrillId } from "@/lib/drills/types";

/**
 * Today's score so far: the day's session (null before the first test of the day), whether the user has
 * locked the score in ("Use this score"), and the runs that count, oldest first.
 */
export type DayState = { sessionId: string | null; locked: boolean; runs: { drillId: DrillId; score: number }[] };

export const EMPTY_DAY: DayState = { sessionId: null, locked: false, runs: [] };

/** Whether a test of this skill now counts toward today's score: its first test today, before the score is locked. */
export function countsToday(day: DayState, drillId: DrillId): boolean {
  return !day.locked && !day.runs.some((r) => r.drillId === drillId);
}

/** The day's session is stored with planned_drills = { kind: "daily" }; older sessions held a plan (an array). */
export function isDailySession(planned: unknown): boolean {
  return typeof planned === "object" && planned !== null && (planned as { kind?: unknown }).kind === "daily";
}
