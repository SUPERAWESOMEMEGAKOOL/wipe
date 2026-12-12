import { expect, test } from "vitest";
import { createStaircase, stepStaircase } from "./staircase";

test("3 right goes up, 1 wrong goes down", () => {
  let s = createStaircase(3, 1, 12);
  s = stepStaircase(s, true);
  s = stepStaircase(s, true);
  expect(s.level).toBe(3);
  s = stepStaircase(s, true);
  expect(s).toMatchObject({ level: 4, streak: 0 });
  s = stepStaircase(s, false);
  expect(s).toMatchObject({ level: 3, streak: 0 });
});

test("a wrong answer resets the streak", () => {
  let s = createStaircase(3, 1, 12);
  s = stepStaircase(s, true);
  s = stepStaircase(s, true);
  s = stepStaircase(s, false);
  s = stepStaircase(s, true);
  expect(s).toMatchObject({ level: 2, streak: 1 });
});

test("staircase respects min and max", () => {
  expect(stepStaircase(createStaircase(1, 1, 12), false).level).toBe(1);
  let s = createStaircase(12, 1, 12);
  for (let i = 0; i < 3; i++) s = stepStaircase(s, true);
  expect(s.level).toBe(12);
});
