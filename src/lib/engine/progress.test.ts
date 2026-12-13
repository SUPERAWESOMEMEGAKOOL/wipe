import { expect, test } from "vitest";
import { changeVsDayOne, progressIndex, progressVsDayOne, resultsSummary } from "./progress";

test("progress uses median of last 5", () => {
  expect(progressIndex(10, [1, 1, 12, 12, 11, 13, 12], true)).toBeCloseTo(0.2);
});

test("progress inverted for reaction", () => {
  expect(progressIndex(300, [270], false)).toBeCloseTo(0.1);
});

test("progress index (the planner's number) stays a fraction: null when Day One is 0 or no runs", () => {
  expect(progressIndex(0, [5], true)).toBeNull();
  expect(progressIndex(10, [], true)).toBeNull();
});

test("results summary: new PB and vs Day One", () => {
  expect(resultsSummary({ score: 30, previousScoresAtLevel: [20, 25], dayOne: 24, higherIsBetter: true, comparableToDayOne: true }))
    .toEqual({ pb: 25, isNewPb: true, pbDelta: 5, vsDayOne: { kind: "percent", value: 0.25 } });
});

test("results summary: first run has no PB to compare", () => {
  expect(resultsSummary({ score: 30, previousScoresAtLevel: [], dayOne: null, higherIsBetter: true, comparableToDayOne: true }))
    .toEqual({ pb: null, isNewPb: false, pbDelta: null, vsDayOne: null });
});

test("results summary: lower is better (reaction)", () => {
  const s = resultsSummary({ score: 270, previousScoresAtLevel: [300, 290], dayOne: 300, higherIsBetter: false, comparableToDayOne: true });
  expect(s.pb).toBe(290);
  expect(s.isNewPb).toBe(true);
  expect(s.pbDelta).toBe(-20);
  expect(s.vsDayOne?.kind).toBe("percent");
  expect(s.vsDayOne?.value).toBeCloseTo(0.1);
});

test("results summary: training runs are not compared to Day One", () => {
  expect(resultsSummary({ score: 30, previousScoresAtLevel: [], dayOne: 24, higherIsBetter: true, comparableToDayOne: false }).vsDayOne).toBeNull();
});

test("change vs Day One: a percentage, or a plain difference when Day One is 0", () => {
  expect(changeVsDayOne(10, 12, true)).toEqual({ kind: "percent", value: expect.closeTo(0.2) });
  expect(changeVsDayOne(0, 5, true)).toEqual({ kind: "points", value: 5 });
  expect(changeVsDayOne(0, 0, true)).toEqual({ kind: "points", value: 0 });
  // Lower is better: a drop is an improvement, in both forms.
  expect(changeVsDayOne(300, 270, false)).toEqual({ kind: "percent", value: expect.closeTo(0.1) });
  expect(changeVsDayOne(0, 3, false)).toEqual({ kind: "points", value: -3 });
});

test("profile progress with a Day One of 0 shows the difference from the median of the last 5", () => {
  expect(progressVsDayOne(0, [1, 9, 4, 6, 5, 7], true)).toEqual({ kind: "points", value: 6 });
  expect(progressVsDayOne(10, [12], true)).toEqual({ kind: "percent", value: expect.closeTo(0.2) });
  expect(progressVsDayOne(0, [], true)).toBeNull();
});

test("results summary with a Day One of 0", () => {
  expect(resultsSummary({ score: 4, previousScoresAtLevel: [], dayOne: 0, higherIsBetter: true, comparableToDayOne: true }).vsDayOne)
    .toEqual({ kind: "points", value: 4 });
});
