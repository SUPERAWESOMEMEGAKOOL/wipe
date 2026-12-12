import { expect, test } from "vitest";
import { applyRunToSkillState } from "./skill-state";
import type { DrillResult } from "@/lib/drills/types";

const run = (p: Partial<DrillResult>): DrillResult => ({
  drillId: "sprint", mode: "training", levelStart: 1, levelEnd: 1, score: 0, accuracy: null,
  medianRtMs: null, atStandardSettings: false, endedEarly: false, trials: [],
  startedAt: "2026-06-10T12:00:00.000Z", durationMs: 1000, ...p,
});

test("skill state keeps best per level", () => {
  const s1 = applyRunToSkillState(null, run({ levelStart: 3, levelEnd: 3, score: 20 }));
  const s2 = applyRunToSkillState(s1, run({ levelStart: 3, levelEnd: 3, score: 15 }));
  expect(s2.personalBest["3"]).toBe(20);
  expect(s2.currentLevel).toBe(3);
});

test("skill state moves current level to level end", () => {
  const s = applyRunToSkillState(null, run({ drillId: "chain", levelStart: 3, levelEnd: 5, score: 6 }));
  expect(s).toMatchObject({ drillId: "chain", currentLevel: 5, lastPlayedAt: "2026-06-10T12:00:00.000Z" });
});

test("lower is better for snap PBs", () => {
  const s1 = applyRunToSkillState(null, run({ drillId: "snap", score: 300 }));
  const s2 = applyRunToSkillState(s1, run({ drillId: "snap", score: 280 }));
  expect(s2.personalBest["1"]).toBe(280);
});
