import { expect, test } from "vitest";
import { levelFromBaseline, sessionStartLevel } from "./levels";

test("chain span 7 starts at length 6 (level 5)", () => {
  expect(levelFromBaseline("chain", 7)).toBe(5);
});

test("low chain span starts at level 1", () => {
  expect(levelFromBaseline("chain", 0)).toBe(1);
  expect(levelFromBaseline("chain", 3)).toBe(1);
});

test("sprint baseline 25 → level 3", () => {
  expect(levelFromBaseline("sprint", 25)).toBe(3);
});

test("snap always starts at level 1", () => {
  expect(levelFromBaseline("snap", 250)).toBe(1);
});

test("session start is last level minus one", () => {
  expect(sessionStartLevel(5, 2)).toBe(4);
  expect(sessionStartLevel(1, 2)).toBe(1);
  expect(sessionStartLevel(null, 2)).toBe(2);
});
