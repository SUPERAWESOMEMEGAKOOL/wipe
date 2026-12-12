import { expect, test } from "vitest";
import { nextLevelAfterRun } from "./between-runs";

test("low accuracy drops a level", () => {
  expect(nextLevelAfterRun({ level: 3, maxLevel: 7, accuracy: 0.6, scoresAtLevel: [20], higherIsBetter: true }))
    .toEqual({ level: 2, offerLevelUp: false });
});

test("low accuracy at level 1 stays at 1", () => {
  expect(nextLevelAfterRun({ level: 1, maxLevel: 7, accuracy: 0.5, scoresAtLevel: [5], higherIsBetter: true }).level).toBe(1);
});

test("two PBs in a row offers level up", () => {
  expect(nextLevelAfterRun({ level: 3, maxLevel: 7, accuracy: 0.9, scoresAtLevel: [10, 12, 13], higherIsBetter: true }))
    .toEqual({ level: 3, offerLevelUp: true });
  expect(nextLevelAfterRun({ level: 3, maxLevel: 7, accuracy: 0.9, scoresAtLevel: [10, 12, 11], higherIsBetter: true }).offerLevelUp).toBe(false);
});

test("needs at least 3 runs at the level", () => {
  expect(nextLevelAfterRun({ level: 3, maxLevel: 7, accuracy: 0.9, scoresAtLevel: [10, 12], higherIsBetter: true }).offerLevelUp).toBe(false);
});

test("no level up offer at max level", () => {
  expect(nextLevelAfterRun({ level: 7, maxLevel: 7, accuracy: 0.9, scoresAtLevel: [10, 12, 13], higherIsBetter: true }).offerLevelUp).toBe(false);
});

test("snap: lower is better for PBs", () => {
  expect(nextLevelAfterRun({ level: 1, maxLevel: 3, accuracy: null, scoresAtLevel: [300, 280, 270], higherIsBetter: false }).offerLevelUp).toBe(true);
  expect(nextLevelAfterRun({ level: 1, maxLevel: 3, accuracy: null, scoresAtLevel: [300, 280, 290], higherIsBetter: false }).offerLevelUp).toBe(false);
});
