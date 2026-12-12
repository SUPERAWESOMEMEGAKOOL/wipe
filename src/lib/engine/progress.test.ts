import { expect, test } from "vitest";
import { progressIndex, resultsSummary } from "./progress";

test("progress uses median of last 5", () => {
  expect(progressIndex(10, [1, 1, 12, 12, 11, 13, 12], true)).toBeCloseTo(0.2);
});

test("progress inverted for reaction", () => {
  expect(progressIndex(300, [270], false)).toBeCloseTo(0.1);
});

test("progress null when Day One is 0 or no runs", () => {
  expect(progressIndex(0, [5], true)).toBeNull();
  expect(progressIndex(10, [], true)).toBeNull();
});

test("results summary: new PB and vs Day One", () => {
  expect(resultsSummary({ score: 30, previousScoresAtLevel: [20, 25], dayOne: 24, higherIsBetter: true, comparableToDayOne: true }))
    .toEqual({ pb: 25, isNewPb: true, pbDelta: 5, vsDayOne: 0.25 });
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
  expect(s.vsDayOne).toBeCloseTo(0.1);
});

test("results summary: training runs are not compared to Day One", () => {
  expect(resultsSummary({ score: 30, previousScoresAtLevel: [], dayOne: 24, higherIsBetter: true, comparableToDayOne: false }).vsDayOne).toBeNull();
});
