import { expect, test } from "vitest";
import { isValidTrial, randomForeperiod, scoreSnap } from "./snap";
import { createRng } from "@/lib/random";

const rt = (rtMs: number) => ({ rtMs, falseStart: false });
const fs = { rtMs: null, falseStart: true };

test("median of valid trials, anticipations and false starts counted", () => {
  expect(scoreSnap([rt(250), rt(300), rt(90), fs, rt(280)])).toEqual({
    medianRtMs: 280, validCount: 3, falseStarts: 1, anticipations: 1,
  });
});

test("no valid trials gives null, not NaN", () => {
  expect(scoreSnap([fs, fs, rt(50)]).medianRtMs).toBeNull();
  expect(scoreSnap([]).medianRtMs).toBeNull();
});

test("100 ms is valid, 99 ms is not", () => {
  expect(isValidTrial(rt(100))).toBe(true);
  expect(isValidTrial(rt(99))).toBe(false);
});

test("foreperiod stays within bounds", () => {
  const rng = createRng(4);
  for (let i = 0; i < 1000; i++) {
    const f = randomForeperiod(rng, 1500, 3500);
    expect(f).toBeGreaterThanOrEqual(1500);
    expect(f).toBeLessThanOrEqual(3500);
  }
});

import { snapRunOutcome, MIN_VALID_FOR_TEST } from "./snap";

test("keeps going until the target of valid tries", () => {
  expect(snapRunOutcome([rt(250), rt(260)], 7, "baseline")).toBe("continue");
  expect(snapRunOutcome(Array(7).fill(rt(250)), 7, "baseline")).toBe("finish");
});

test("baseline with too few valid tries after the cap restarts, never saves", () => {
  const tries = [rt(250), ...Array(20).fill(fs)];
  expect(snapRunOutcome(tries, 7, "baseline")).toBe("restart");
  expect(snapRunOutcome(tries, 7, "standard")).toBe("restart");
  expect(MIN_VALID_FOR_TEST).toBe(5);
});

test("training may finish at the cap with a few valid tries, but not with none", () => {
  expect(snapRunOutcome([rt(250), ...Array(20).fill(fs)], 7, "training")).toBe("finish");
  expect(snapRunOutcome(Array(21).fill(fs), 7, "training")).toBe("restart");
});

test("every Snap level uses 5 tries, like Human Benchmark", async () => {
  const { DRILLS } = await import("@/lib/drills/registry");
  for (const l of DRILLS.snap.table.levels) expect(l.trials).toBe(5);
});

import { snapAccuracy } from "./snap";

test("accuracy is valid tries out of all tries (false starts and anticipations are misses)", () => {
  expect(snapAccuracy([rt(250), rt(260), fs, rt(50)])).toBe(0.5);
  expect(snapAccuracy(Array(5).fill(rt(250)))).toBe(1);
  expect(snapAccuracy([])).toBeNull();
});
