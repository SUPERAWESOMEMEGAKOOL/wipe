import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";

/** Local midnight at the start of `now`'s day: "today" follows the user's own clock. */
export function startOfToday(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * The drills done today (a saved run or a baseline/checkpoint test, each drill counted once), and how
 * full the home brain is: one equal share per drill, so doing every drill fills it completely.
 */
export function todayFill(
  played: { drillId: string; at: string }[],
  now: Date,
): { done: DrillId[]; fraction: number } {
  const since = startOfToday(now).getTime();
  const seen = new Set(played.filter((p) => Date.parse(p.at) >= since).map((p) => p.drillId));
  const done = DRILL_ORDER.filter((d) => seen.has(d));
  return { done, fraction: done.length / DRILL_ORDER.length };
}

/** Milliseconds from `now` to the next local midnight, when "today" starts over. */
export function msUntilTomorrow(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
}

/** The local date as a number, yyyymmdd (e.g. 20261214): the same all day, for picking the day's test content. */
export function dayKey(now: Date): number {
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
}
