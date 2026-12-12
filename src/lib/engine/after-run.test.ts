import { expect, test } from "vitest";
import { afterRun, startLevelFor } from "./after-run";
import type { DrillResult } from "@/lib/drills/types";
import type { SkillState } from "./skill-state";

const run = (p: Partial<DrillResult>): DrillResult => ({
  drillId: "word-burst", mode: "training", levelStart: 2, levelEnd: 2, score: 10, accuracy: 0.9,
  medianRtMs: null, atStandardSettings: false, endedEarly: false, trials: [],
  startedAt: "2026-06-10T12:00:00.000Z", durationMs: 60000, ...p,
});
const state = (p: Partial<SkillState>): SkillState => ({ drillId: "word-burst", currentLevel: 2, personalBest: {}, lastPlayedAt: null, ...p });

test("timed drill with low accuracy drops a level", () => {
  const r = afterRun(state({}), run({ accuracy: 0.5 }), []);
  expect(r.state.currentLevel).toBe(1);
  expect(r.offerLevelUp).toBe(false);
});

test("timed drill offers level up after two PBs in a row", () => {
  const r = afterRun(state({}), run({ score: 14 }), [10, 12]);
  expect(r.offerLevelUp).toBe(true);
  expect(r.state.currentLevel).toBe(2);
  expect(r.state.personalBest["2"]).toBe(14);
});

test("staircase drill keeps the level it reached", () => {
  const r = afterRun(state({ drillId: "chain", currentLevel: 3 }), run({ drillId: "chain", levelStart: 3, levelEnd: 5, score: 6 }), []);
  expect(r.state.currentLevel).toBe(5);
});

test("standard test changes nothing but the last played time", () => {
  const prev = state({ currentLevel: 3, personalBest: { "3": 12 } });
  const r = afterRun(prev, run({ mode: "standard", levelStart: 1, levelEnd: 1, score: 30, atStandardSettings: true }), []);
  expect(r.state).toEqual({ ...prev, lastPlayedAt: "2026-06-10T12:00:00.000Z" });
  expect(r.offerLevelUp).toBe(false);
});

test("warm-up: staircase drills start one level lower, timed drills at their level", () => {
  expect(startLevelFor("chain", state({ drillId: "chain", currentLevel: 4 }), true)).toBe(3);
  expect(startLevelFor("chain", state({ drillId: "chain", currentLevel: 4 }), false)).toBe(4);
  expect(startLevelFor("sprint", state({ drillId: "sprint", currentLevel: 4 }), true)).toBe(4);
  expect(startLevelFor("sprint", null, true)).toBe(1);
});
