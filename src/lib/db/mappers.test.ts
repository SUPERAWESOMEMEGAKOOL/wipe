import { expect, test } from "vitest";
import {
  drillResultToRow, isUniqueViolation, rowToDrillResult, rowToSkillState, rowToTestResult, rowsToTestResults, skillStateToRow,
} from "./mappers";
import type { DrillResult } from "@/lib/drills/types";
import type { SkillState } from "@/lib/engine/skill-state";

const result: DrillResult = {
  drillId: "sprint", mode: "training", levelStart: 3, levelEnd: 3, score: 21, accuracy: null,
  medianRtMs: null, atStandardSettings: false, endedEarly: false,
  trials: [{ index: 0, level: 3, correct: true, rtMs: 1800, data: { text: "2 + 3" }, at: 1800 }],
  startedAt: "2026-06-10T12:00:00.000Z", durationMs: 90000,
};

test("drill result round-trips through a row", () => {
  const row = drillResultToRow(result, "s1");
  expect(row.session_id).toBe("s1");
  expect(row.drill_id).toBe("sprint");
  expect(rowToDrillResult(row)).toEqual(result);
});

test("numeric columns returned as strings are converted to numbers", () => {
  const row = { ...drillResultToRow({ ...result, accuracy: 0.5, medianRtMs: 250 }, null), score: "21", accuracy: "0.5", median_rt_ms: "250" };
  const r = rowToDrillResult(row as never);
  expect(r.score).toBe(21);
  expect(r.accuracy).toBe(0.5);
  expect(r.medianRtMs).toBe(250);
});

test("skill state round-trips", () => {
  const s: SkillState = { drillId: "chain", currentLevel: 4, personalBest: { "3": 5 }, lastPlayedAt: "2026-06-10T12:00:00.000Z" };
  expect(rowToSkillState(skillStateToRow(s))).toEqual(s);
});

test("test result row maps to camel case", () => {
  expect(rowToTestResult({ kind: "baseline", checkpoint_number: null, drill_id: "snap", raw_score: "280", details: {}, taken_at: "2026-06-10T12:00:00Z" }))
    .toEqual({ kind: "baseline", checkpointNumber: null, drillId: "snap", rawScore: 280, details: {}, takenAt: "2026-06-10T12:00:00Z" });
});

test("test results skip drills Wipe no longer has", () => {
  const row = { kind: "baseline" as const, checkpoint_number: null, raw_score: 5, details: {}, taken_at: "2026-06-10T12:00:00Z" };
  const out = rowsToTestResults([{ ...row, drill_id: "chain" }, { ...row, drill_id: "retired-drill" }]);
  expect(out).toHaveLength(1);
  expect(out[0].drillId).toBe("chain");
});

test("isUniqueViolation", () => {
  expect(isUniqueViolation({ code: "23505" })).toBe(true);
  expect(isUniqueViolation({ code: "42501" })).toBe(false);
  expect(isUniqueViolation(null)).toBe(false);
});
