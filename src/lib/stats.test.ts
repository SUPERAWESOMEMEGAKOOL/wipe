import { expect, test } from "vitest";
import { median, percentChange } from "./stats";

test("median odd/even/empty", () => {
  expect(median([3, 1, 2])).toBe(2);
  expect(median([1, 2, 3, 10])).toBe(2.5);
  expect(median([])).toBeNull();
});

test("median does not mutate input", () => {
  const xs = [3, 1, 2];
  median(xs);
  expect(xs).toEqual([3, 1, 2]);
});

test("percentChange", () => {
  expect(percentChange(10, 12)).toBeCloseTo(0.2);
  expect(percentChange(0, 5)).toBeNull();
});
