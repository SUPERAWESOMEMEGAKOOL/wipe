import { describe, expect, test } from "vitest";
import { batteryStatus, dayOneScores, standardScores } from "./battery";
import type { TestResult } from "@/lib/db/types";
import type { DrillResult } from "@/lib/drills/types";
import { DRILL_ORDER } from "@/lib/drills/registry";

const tr = (p: Partial<TestResult>): TestResult => ({
  kind: "baseline", checkpointNumber: null, drillId: "chain", rawScore: 5, details: {}, takenAt: "2026-01-01T10:00:00Z", ...p,
});
const fullBaseline = DRILL_ORDER.map((d, i) => tr({ drillId: d, rawScore: i + 1, takenAt: `2026-01-0${i + 1}T10:00:00Z` }));

test("baseline in progress", () => {
  const s = batteryStatus(fullBaseline.slice(0, 2), new Date("2026-01-03T00:00:00Z"));
  expect(s).toMatchObject({ baselineDone: ["chain", "word-burst"], baselineComplete: false, checkpointDue: false });
});

test("complete baseline: checkpoint due 28 days after the last baseline drill", () => {
  expect(batteryStatus(fullBaseline, new Date("2026-02-01T00:00:00Z"))).toMatchObject({
    baselineComplete: true, lastBatteryAt: "2026-01-05T10:00:00Z", checkpointDue: false, activeCheckpoint: null,
  });
  expect(batteryStatus(fullBaseline, new Date("2026-02-02T10:00:00Z")).checkpointDue).toBe(true);
});

test("baseline is complete with the five current skills even without Pattern", () => {
  // A Pattern result saved before Thinking was removed is not loaded, so the five others complete it.
  expect(batteryStatus(fullBaseline, new Date("2026-01-06T00:00:00Z")).baselineComplete).toBe(true);
  expect(fullBaseline.map((r) => r.drillId)).toEqual(["chain", "word-burst", "snap", "sprint", "typing"]);
});

test("checkpoint in progress is continued, not restarted", () => {
  const results = [...fullBaseline, tr({ kind: "checkpoint", checkpointNumber: 1, drillId: "chain", takenAt: "2026-02-03T10:00:00Z" })];
  expect(batteryStatus(results, new Date("2026-02-04T00:00:00Z"))).toMatchObject({
    activeCheckpoint: { number: 1, done: ["chain"] }, checkpointDue: true,
  });
});

test("finished checkpoint resets the 28-day clock", () => {
  const cp = DRILL_ORDER.map((d) => tr({ kind: "checkpoint", checkpointNumber: 1, drillId: d, takenAt: "2026-02-03T10:00:00Z" }));
  const s = batteryStatus([...fullBaseline, ...cp], new Date("2026-02-10T00:00:00Z"));
  expect(s).toMatchObject({ lastBatteryAt: "2026-02-03T10:00:00Z", checkpointDue: false, activeCheckpoint: null, checkpointNumbers: [1] });
});

test("Day One scores", () => {
  expect(dayOneScores(fullBaseline.slice(0, 1))).toMatchObject({ chain: 1, "word-burst": null });
});

test("standard scores merge standard runs and checkpoints in time order", () => {
  const run = (score: number, startedAt: string, atStandardSettings = true) =>
    ({ drillId: "sprint", score, startedAt, atStandardSettings }) as DrillResult;
  const results = [tr({ kind: "checkpoint", checkpointNumber: 1, drillId: "sprint", rawScore: 30, takenAt: "2026-02-03T10:00:00Z" })];
  const runs = [run(25, "2026-01-20T10:00:00Z"), run(99, "2026-01-21T10:00:00Z", false), run(35, "2026-02-10T10:00:00Z")];
  expect(standardScores("sprint", results, runs)).toEqual([25, 30, 35]);
});

import { lastStandardAt } from "./battery";

test("last standard-settings time is the latest baseline, checkpoint or standard run", () => {
  const run = (startedAt: string, atStandardSettings: boolean) =>
    ({ drillId: "sprint", score: 1, startedAt, atStandardSettings }) as DrillResult;
  const baseline = [tr({ drillId: "sprint", takenAt: "2026-01-01T10:00:00Z" })];
  expect(lastStandardAt("sprint", baseline, [])?.toISOString()).toBe("2026-01-01T10:00:00.000Z");
  expect(lastStandardAt("sprint", baseline, [run("2026-01-09T10:00:00Z", true), run("2026-01-20T10:00:00Z", false)])?.toISOString())
    .toBe("2026-01-09T10:00:00.000Z");
  const cp = tr({ kind: "checkpoint", checkpointNumber: 1, drillId: "sprint", takenAt: "2026-02-01T10:00:00Z" });
  expect(lastStandardAt("sprint", [...baseline, cp], [])?.toISOString()).toBe("2026-02-01T10:00:00.000Z");
  expect(lastStandardAt("chain", baseline, [])).toBeNull();
});

describe("a drill added later (Typing)", () => {
  const FIVE = DRILL_ORDER.filter((d) => d !== "typing");
  const oldBaseline = FIVE.map((d) => tr({ drillId: d, takenAt: "2026-01-01T10:00:00Z" }));
  const oldCheckpoint = FIVE.map((d) => tr({ kind: "checkpoint", checkpointNumber: 1, drillId: d, takenAt: "2026-02-01T10:00:00Z" }));
  const typingBaseline = tr({ drillId: "typing", takenAt: "2026-02-20T10:00:00Z" });

  test("an existing user's baseline is not complete until they take the typing test", () => {
    const s = batteryStatus([...oldBaseline, ...oldCheckpoint], new Date("2026-02-15T00:00:00Z"));
    expect(s).toMatchObject({ baselineComplete: false, baselineDone: FIVE, checkpointDue: false });
  });

  test("checkpoints finished before typing existed stay finished; the 28 days count from the typing test", () => {
    const s = batteryStatus([...oldBaseline, ...oldCheckpoint, typingBaseline], new Date("2026-03-01T00:00:00Z"));
    expect(s).toMatchObject({ baselineComplete: true, activeCheckpoint: null, checkpointNumbers: [1], lastBatteryAt: "2026-02-20T10:00:00Z", checkpointDue: false });
    expect(batteryStatus([...oldBaseline, ...oldCheckpoint, typingBaseline], new Date("2026-03-21T00:00:00Z")).checkpointDue).toBe(true);
  });

  test("a checkpoint started after the typing baseline needs typing too", () => {
    const cp2 = FIVE.map((d) => tr({ kind: "checkpoint", checkpointNumber: 2, drillId: d, takenAt: "2026-03-25T10:00:00Z" }));
    const s = batteryStatus([...oldBaseline, ...oldCheckpoint, typingBaseline, ...cp2], new Date("2026-03-26T00:00:00Z"));
    expect(s.activeCheckpoint).toEqual({ number: 2, done: FIVE });
    const finished = [...oldBaseline, ...oldCheckpoint, typingBaseline, ...cp2, tr({ kind: "checkpoint", checkpointNumber: 2, drillId: "typing", takenAt: "2026-03-25T10:05:00Z" })];
    expect(batteryStatus(finished, new Date("2026-03-26T00:00:00Z"))).toMatchObject({ activeCheckpoint: null, lastBatteryAt: "2026-03-25T10:05:00Z" });
  });
});
