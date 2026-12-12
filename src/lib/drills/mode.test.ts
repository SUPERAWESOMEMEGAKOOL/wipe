import { expect, test } from "vitest";
import { buildResult, levelForMode } from "./mode";

test("baseline and standard runs use the standard level", () => {
  expect(levelForMode("sprint", "baseline", 2)).toBe(5);
  expect(levelForMode("sprint", "standard", 2)).toBe(5);
});

test("practice uses level 1, training uses the given level", () => {
  expect(levelForMode("sprint", "practice", 4)).toBe(1);
  expect(levelForMode("sprint", "training", 4)).toBe(4);
});

test("buildResult fills timing and standard flag", () => {
  const r = buildResult({
    drillId: "snap", mode: "standard", levelStart: 1, levelEnd: 1, score: 250, accuracy: null,
    medianRtMs: 250, endedEarly: false, trials: [], startedAtMs: Date.parse("2026-06-10T12:00:00Z"), endedAtMs: Date.parse("2026-06-10T12:01:00Z"),
  });
  expect(r).toMatchObject({ atStandardSettings: true, startedAt: "2026-06-10T12:00:00.000Z", durationMs: 60000 });
  expect(buildResult({ ...r, mode: "training", startedAtMs: 0, endedAtMs: 1 }).atStandardSettings).toBe(false);
});
