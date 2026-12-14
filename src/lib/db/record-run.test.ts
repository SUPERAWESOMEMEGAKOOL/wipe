import { expect, test, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DrillResult } from "@/lib/drills/types";
import { recordRun } from "./record-run";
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
  drillId: "sprint", mode: "standard", levelStart: 5, levelEnd: 5, score: 21, accuracy: 0.9,
  medianRtMs: null, atStandardSettings: true, endedEarly: false, trials: [],
  startedAt: "2026-06-10T12:00:00.000Z", durationMs: 60000,
};
const RUN_ID = "11111111-1111-4111-8111-111111111111";
const record = (sb: SupabaseClient) => recordRun(sb, result, "session-1", [], RUN_ID);

test("the run is saved in one database call, under the run's id", async () => {
  const db = fakeDb();
  await record(db.sb);
  expect(db.calls).toHaveLength(1);
  expect(db.calls[0].name).toBe("record_drill_run");
  expect(db.calls[0].args.run).toMatchObject({ id: RUN_ID, score: 21, session_id: "session-1", drill_id: "sprint" });
  expect(db.calls[0].args.state).toEqual({
    drill_id: "sprint", current_level: 5, personal_best: {}, last_played_at: result.startedAt,
  });
});

test("a failed save can be retried with the same result and id", async () => {
  const db = fakeDb([{ error: { message: "Failed to fetch" } }]);
  await expect(record(db.sb)).rejects.toThrow("Failed to fetch");
  await record(db.sb);
  expect(db.calls.map((c) => c.args.run.id)).toEqual([RUN_ID, RUN_ID]);
});

test("a retry after the first save did arrive is accepted (already saved)", async () => {
  const db = fakeDb([{ data: "already-saved" }]);
  await expect(record(db.sb)).resolves.toBeDefined();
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

test("the sparkline history is the past standard scores plus this one", async () => {
  const past = [18, 19, 20].map((score) => ({ ...result, score }));
  const practice = { ...result, mode: "training" as const, score: 3 };
  const recorded = await recordRun(fakeDb().sb, result, null, [...past, practice], RUN_ID);
  expect(recorded.history).toEqual([18, 19, 20, 21]);
});
