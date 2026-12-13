import { beforeEach, expect, test, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DrillResult } from "@/lib/drills/types";
import { recordRun } from "./record-run";
import { getLevelHistory } from "./queries";
import type { LevelHistory } from "@/lib/engine/level-history";

// Earlier runs come from the database (getLevelHistory), not from the last 50 runs the page loaded.
vi.mock("./queries", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./queries")>()),
  getLevelHistory: vi.fn(),
}));
const levelHistory = vi.mocked(getLevelHistory);
const NONE: LevelHistory = { count: 0, last: null, bestBeforeLast: null };
beforeEach(() => {
  levelHistory.mockReset();
  levelHistory.mockResolvedValue(NONE);
});

type DbError = { code?: string; message: string } | null;
type Call = { name: string; args: { run: Record<string, unknown>; state: Record<string, unknown> } };

/**
 * A fake Supabase client. Runs are saved with one call to the record_drill_run database function;
 * each call takes the next queued reply (none = "saved"). Nothing else may write.
 */
function fakeDb(replies: ({ data: string } | { error: DbError })[] = []) {
  const calls: Call[] = [];
  const sb = {
    rpc: async (name: string, args: Call["args"]) => {
      calls.push({ name, args });
      const reply = replies.shift() ?? { data: "saved" };
      return "error" in reply ? { data: null, error: reply.error } : { data: reply.data, error: null };
    },
    from: () => { throw new Error("runs must be saved with record_drill_run, not a direct insert or upsert"); },
  } as unknown as SupabaseClient;
  return { sb, calls };
}

const result: DrillResult = {
  drillId: "sprint", mode: "training", levelStart: 3, levelEnd: 3, score: 21, accuracy: 0.9,
  medianRtMs: null, atStandardSettings: false, endedEarly: false, trials: [],
  startedAt: "2026-06-10T12:00:00.000Z", durationMs: 60000,
};
const RUN_ID = "11111111-1111-4111-8111-111111111111";
const record = (sb: SupabaseClient) => recordRun(sb, result, "session-1", null, [], 20, RUN_ID);

test("the run and the new level are saved together, in one database call, under the run's id", async () => {
  const db = fakeDb();
  const recorded = await record(db.sb);
  expect(db.calls).toHaveLength(1);
  expect(db.calls[0].name).toBe("record_drill_run");
  expect(db.calls[0].args.run).toMatchObject({ id: RUN_ID, score: 21, session_id: "session-1", drill_id: "sprint" });
  expect(db.calls[0].args.state).toEqual({
    drill_id: "sprint", current_level: recorded.state.currentLevel, personal_best: { "3": 21 }, last_played_at: result.startedAt,
  });
});

test("a failed save can be retried with the same result and id", async () => {
  const db = fakeDb([{ error: { message: "Failed to fetch" } }]);
  await expect(record(db.sb)).rejects.toThrow("Failed to fetch");
  const recorded = await record(db.sb);
  expect(db.calls.map((c) => c.args.run.id)).toEqual([RUN_ID, RUN_ID]);
  expect(recorded.state.currentLevel).toBe(3);
});

test("a retry after the first save did arrive is accepted (already saved)", async () => {
  const db = fakeDb([{ data: "already-saved" }]);
  const recorded = await record(db.sb);
  expect(recorded.state.currentLevel).toBe(3);
});

test("a database without migration 0002 gives an error that says what to run", async () => {
  const db = fakeDb([{ error: { code: "PGRST202", message: "Could not find the function public.record_drill_run(run, state)" } }]);
  await expect(record(db.sb)).rejects.toThrow("0002_record_drill_run.sql");
});

test("a database without migration 0003 says what to run when saving a Typing run", async () => {
  const db = fakeDb([{ error: { code: "23514", message: 'new row for relation "drill_runs" violates check constraint "drill_runs_drill_id_check"' } }]);
  await expect(record(db.sb)).rejects.toThrow("0003_typing_drill.sql");
});

import { newRunId } from "./record-run";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test("run ids are UUID v4, also where crypto.randomUUID is missing (plain http)", () => {
  expect(newRunId()).toMatch(UUID_V4);
  const real = globalThis.crypto;
  // Like a plain-http page: getRandomValues exists, randomUUID does not.
  vi.stubGlobal("crypto", { getRandomValues: real.getRandomValues.bind(real) });
  try {
    expect("randomUUID" in globalThis.crypto).toBe(false);
    const ids = new Set(Array.from({ length: 50 }, newRunId));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(id).toMatch(UUID_V4);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("PB and level-up use the whole history from the database, not the runs the page loaded", async () => {
  // 200 earlier runs at this level: the best (25) was long ago, the last run (21) matched the best before it.
  levelHistory.mockResolvedValue({ count: 200, last: 21, bestBeforeLast: 25 });
  const recent = Array.from({ length: 50 }, () => ({ ...result, score: 5 }));
  const recorded = await recordRun(fakeDb().sb, result, null, null, recent, 20, RUN_ID);
  expect(recorded.summary).toMatchObject({ pb: 25, isNewPb: false, pbDelta: -4 });
  expect(recorded.offerLevelUp).toBe(false); // the last run (21) did not match the best before it (25)
  expect(levelHistory).toHaveBeenCalledWith(expect.anything(), { drillId: "sprint", mode: "training", level: 3, higherIsBetter: true, excludeRunId: RUN_ID });
});

test("two PBs in a row across a long history still offers a level up", async () => {
  levelHistory.mockResolvedValue({ count: 120, last: 25, bestBeforeLast: 24 });
  const recorded = await recordRun(fakeDb().sb, { ...result, score: 26 }, null, null, [], 20, RUN_ID);
  expect(recorded.offerLevelUp).toBe(true);
  expect(recorded.summary).toMatchObject({ pb: 25, isNewPb: true });
});

test("standard tests take their PB from Day One and every earlier standard test, whatever the level", async () => {
  levelHistory.mockResolvedValue({ count: 3, last: 31, bestBeforeLast: 40 });
  const standard = { ...result, mode: "standard" as const, levelStart: 5, levelEnd: 5, atStandardSettings: true, score: 35 };
  const recorded = await recordRun(fakeDb().sb, standard, null, null, [], 20, RUN_ID);
  expect(recorded.summary).toEqual({ pb: 40, isNewPb: false, pbDelta: -5 });
  // Day One alone counts as the PB to beat.
  levelHistory.mockResolvedValue({ count: 0, last: null, bestBeforeLast: null });
  expect((await recordRun(fakeDb().sb, standard, null, null, [], 50, RUN_ID)).summary).toEqual({ pb: 50, isNewPb: false, pbDelta: -15 });
  expect(levelHistory).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ mode: "standard", level: null }));
});
