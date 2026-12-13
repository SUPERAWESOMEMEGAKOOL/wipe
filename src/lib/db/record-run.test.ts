import { expect, test } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DrillResult } from "@/lib/drills/types";
import { recordRun } from "./record-run";

type DbError = { code?: string; message: string } | null;

/** A fake Supabase client: each insert/upsert takes the next queued error (none = success). */
function fakeDb(insertErrors: DbError[] = [], upsertErrors: DbError[] = []) {
  const inserted: Record<string, unknown>[] = [];
  const upserted: Record<string, unknown>[] = [];
  const sb = {
    auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
    from: () => ({
      insert: async (row: Record<string, unknown>) => {
        const error = insertErrors.shift() ?? null;
        if (!error) inserted.push(row);
        return { error };
      },
      upsert: async (row: Record<string, unknown>) => {
        const error = upsertErrors.shift() ?? null;
        if (!error) upserted.push(row);
        return { error };
      },
    }),
  } as unknown as SupabaseClient;
  return { sb, inserted, upserted };
}

const result: DrillResult = {
  drillId: "sprint", mode: "training", levelStart: 3, levelEnd: 3, score: 21, accuracy: 0.9,
  medianRtMs: null, atStandardSettings: false, endedEarly: false, trials: [],
  startedAt: "2026-06-10T12:00:00.000Z", durationMs: 60000,
};
const RUN_ID = "11111111-1111-4111-8111-111111111111";
const record = (sb: SupabaseClient) => recordRun(sb, result, "session-1", null, [], 20, RUN_ID);

test("the run is saved with its own id", async () => {
  const db = fakeDb();
  await record(db.sb);
  expect(db.inserted).toHaveLength(1);
  expect(db.inserted[0]).toMatchObject({ id: RUN_ID, score: 21, session_id: "session-1" });
  expect(db.upserted).toHaveLength(1);
});

test("a failed save can be retried with the same result", async () => {
  const db = fakeDb([{ message: "Failed to fetch" }]);
  await expect(record(db.sb)).rejects.toThrow("Failed to fetch");
  const recorded = await record(db.sb);
  expect(db.inserted).toHaveLength(1);
  expect(recorded.state.currentLevel).toBe(3);
});

test("retrying after the run saved but the level did not, does not save the run twice", async () => {
  const db = fakeDb([], [{ message: "Failed to fetch" }]);
  await expect(record(db.sb)).rejects.toThrow("Failed to fetch");
  db.inserted.length = 0;
  // The row is already there, so the database refuses the same id again.
  const again = fakeDb([{ code: "23505", message: "duplicate key" }]);
  await record(again.sb);
  expect(again.inserted).toHaveLength(0);
  expect(again.upserted).toHaveLength(1);
});

import { vi } from "vitest";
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
