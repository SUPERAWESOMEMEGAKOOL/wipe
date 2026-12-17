import { expect, test } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getDailyHistory } from "./day";

/** A stand-in for Supabase that returns these session rows for any query. */
const fakeSb = (data: unknown[]) => {
  const q = { select: () => q, eq: () => q, order: () => Promise.resolve({ data, error: null }) };
  return { from: () => q } as unknown as SupabaseClient;
};
const session = (day: string, runs: { drill_id: string; score: number }[]) => ({
  id: day, planned_drills: { kind: "daily" }, started_at: `${day}T10:00:00Z`, completed_at: null,
  drill_runs: runs.map((r) => ({ ...r, started_at: `${day}T10:00:00Z` })),
});

test("a day with only runs of a removed drill (Pattern) is left out, not shown as 0", async () => {
  const history = await getDailyHistory(fakeSb([
    session("2026-12-01", [{ drill_id: "pattern", score: 7 }]),
    session("2026-12-02", [{ drill_id: "snap", score: 275 }]),
  ]));
  expect(history.map((h) => h.day)).toEqual(["2026-12-02T10:00:00Z"]);
});
