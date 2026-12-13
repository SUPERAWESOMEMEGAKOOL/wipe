import { expect, test } from "vitest";
import type { TestResult } from "@/lib/db/types";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import { DRILL_ORDER } from "@/lib/drills/registry";
import type { SkillState } from "./skill-state";
import { buildStats } from "./stats";

const tr = (p: Partial<TestResult>): TestResult => ({
  kind: "baseline", checkpointNumber: null, drillId: "chain", rawScore: 5, details: {}, takenAt: "2026-01-01T10:00:00Z", ...p,
});
const run = (drillId: DrillId, score: number, startedAt: string, standard = false, level = 3): DrillResult => ({
  drillId, mode: standard ? "standard" : "training", levelStart: level, levelEnd: level, score, accuracy: 1, medianRtMs: null,
  atStandardSettings: standard, endedEarly: false, trials: [], startedAt, durationMs: 1000,
});
const per = <T,>(v: T) => Object.fromEntries(DRILL_ORDER.map((d) => [d, v])) as Record<DrillId, T>;
const now = new Date(2026, 0, 20, 15, 0); // local time

test("per drill: Day One, now, change, best, checkpoint, level and chart", () => {
  const results = [
    tr({ drillId: "sprint", rawScore: 20, takenAt: "2026-01-01T10:00:00Z" }),
    tr({ kind: "checkpoint", checkpointNumber: 1, drillId: "sprint", rawScore: 26, takenAt: "2026-01-29T10:00:00Z" }),
  ];
  const runs = per<DrillResult[]>([]);
  runs.sprint = [run("sprint", 99, "2026-01-11T10:00:00Z")];
  const standard = per<DrillResult[]>([]);
  standard.sprint = [run("sprint", 30, "2026-01-10T10:00:00Z", true)];
  const states = per<SkillState | null>(null);
  states.sprint = { drillId: "sprint", currentLevel: 3, personalBest: { "3": 40, "2": 50 }, lastPlayedAt: null };

  const s = buildStats({ results, runs, standard, states, roundsThisWeek: 0 }, now).drills.find((d) => d.drillId === "sprint");
  expect(s).toEqual({
    drillId: "sprint",
    dayOne: { score: 20, takenAt: "2026-01-01T10:00:00Z" },
    now: 28, // median of 30 (standard run) and 26 (checkpoint); the training run does not count
    change: { kind: "percent", value: expect.closeTo(0.4) },
    bestStandard: 30,
    standardCount: 2,
    lastCheckpoint: { number: 1, score: 26 },
    level: 3,
    bestAtLevel: 40,
    chart: [20, 30, 26],
  });
});

test("a drill not retested yet has no change, and lower is better for Snap", () => {
  const standard = per<DrillResult[]>([]);
  standard.snap = [run("snap", 270, "2026-01-10T10:00:00Z", true)];
  const results = [tr({ drillId: "snap", rawScore: 300 }), tr({ drillId: "chain", rawScore: 7 })];
  const st = buildStats({ results, runs: per([]), standard, states: per(null), roundsThisWeek: 0 }, now);
  expect(st.drills.find((d) => d.drillId === "chain")).toMatchObject({ change: null, now: null, chart: [7], level: null });
  expect(st.drills.find((d) => d.drillId === "snap")?.change?.value).toBeCloseTo(0.1);
  expect(st).toMatchObject({ retested: 1, improved: 1 });
});

test("standard tests older than the recent runs still count (all of them are used)", () => {
  // 60 standard tests: more than the 50 recent runs a page loads per drill.
  const standard = per<DrillResult[]>([]);
  standard.sprint = Array.from({ length: 60 }, (_, i) => run("sprint", i === 0 ? 90 : 30, new Date(Date.UTC(2025, 0, 1) + i * 86_400_000).toISOString(), true));
  const s = buildStats({ results: [tr({ drillId: "sprint", rawScore: 20 })], runs: per([]), standard, states: per(null), roundsThisWeek: 0 }, now)
    .drills.find((d) => d.drillId === "sprint");
  expect(s).toMatchObject({ bestStandard: 90, standardCount: 60, now: 30 });
  expect(s?.chart).toHaveLength(61);
});

test("today's rounds since local midnight, oldest first; this week's count is passed through", () => {
  const runs = per<DrillResult[]>([]);
  const at = (day: number, hour: number) => new Date(2026, 0, day, hour).toISOString();
  runs.chain = [run("chain", 6, at(20, 9)), run("chain", 5, at(19, 23))];
  runs.sprint = [run("sprint", 30, at(20, 8), true), run("sprint", 1, at(10, 8))];
  const st = buildStats({ results: [], runs, standard: per([]), states: per(null), roundsThisWeek: 137 }, now);
  expect(st.today.map((r) => [r.drillId, r.score, r.mode])).toEqual([["sprint", 30, "standard"], ["chain", 6, "training"]]);
  expect(st.roundsThisWeek).toBe(137);
});
