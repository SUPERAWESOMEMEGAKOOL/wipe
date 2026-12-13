import { expect, test } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DRILL_ORDER } from "@/lib/drills/registry";
import { getStandardRuns } from "./queries";

/** A fake table of `total` standard runs that, like Supabase, answers range() requests. */
function fakeTable(total: number) {
  const ranges: [number, number][] = [];
  const rows = Array.from({ length: total }, (_, i) => ({
    session_id: null, drill_id: DRILL_ORDER[i % DRILL_ORDER.length], mode: "standard", level_start: 1, level_end: 1,
    score: i, accuracy: 1, median_rt_ms: null, at_standard_settings: true, ended_early: false,
    started_at: new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString(), duration_ms: 1000,
  }));
  const query = {
    select: () => query,
    eq: () => query,
    order: () => query,
    range: async (from: number, to: number) => {
      ranges.push([from, to]);
      return { data: rows.slice(from, to + 1), error: null };
    },
  };
  const sb = { from: () => query } as unknown as SupabaseClient;
  return { sb, ranges };
}

test("reads every standard run in pages of 1000, past Supabase's row limit", async () => {
  const { sb, ranges } = fakeTable(2345);
  const runs = await getStandardRuns(sb);
  expect(ranges).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  expect(DRILL_ORDER.reduce((n, d) => n + runs[d].length, 0)).toBe(2345);
  expect(runs.chain.slice(0, 2).map((r) => r.score)).toEqual([0, DRILL_ORDER.length]);
  expect(runs.chain.every((r) => r.trials.length === 0)).toBe(true);
});

test("an exact multiple of the page size asks once more and stops on the empty page", async () => {
  const { sb, ranges } = fakeTable(1000);
  const runs = await getStandardRuns(sb);
  expect(ranges).toHaveLength(2);
  expect(DRILL_ORDER.reduce((n, d) => n + runs[d].length, 0)).toBe(1000);
});

test("no standard runs gives an empty list for every drill", async () => {
  const runs = await getStandardRuns(fakeTable(0).sb);
  expect(Object.keys(runs).sort()).toEqual([...DRILL_ORDER].sort());
  expect(DRILL_ORDER.every((d) => runs[d].length === 0)).toBe(true);
});
