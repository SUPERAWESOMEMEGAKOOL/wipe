import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";
import { DAY_COUNT, dayScore } from "./daily-score";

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

/** The front page's line under the brain: "Today · 2 of 3", then "Today · 1,840 / 3,000" (and "· final"). */
export function homeDayLabel(day: DayState): string {
  const n = dayScore(day.runs).all.length;
  if (n < DAY_COUNT) return `Today · ${n} of ${DAY_COUNT}`;
  const final = day.locked || n === DRILL_ORDER.length ? " · final" : "";
  return `Today · ${dayScore(day.runs).total.toLocaleString("en-US")} / 3,000${final}`;
}

/**
 * What the score card shows after a test that counted (`before` is the day before it): nothing before the
 * third different skill; then the new score, the score before it (null the first time) and whether it is final.
 */
export function revealAfter(
  before: DayState, drillId: DrillId, score: number,
): { score: ReturnType<typeof dayScore>; previousTotal: number | null; final: boolean } | null {
  const prev = dayScore(before.runs);
  const next = dayScore([...before.runs, { drillId, score }]);
  if (next.all.length < DAY_COUNT) return null;
  return { score: next, previousTotal: prev.all.length >= DAY_COUNT ? prev.total : null, final: next.all.length === DRILL_ORDER.length };
}
