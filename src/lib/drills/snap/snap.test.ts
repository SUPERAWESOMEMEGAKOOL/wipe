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
