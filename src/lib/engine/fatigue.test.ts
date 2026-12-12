import { expect, test } from "vitest";
import { shouldEndEarly } from "./fatigue";

const t = (correct: boolean, level: number) => ({ correct, level });

test("3 wrong at or below start level ends early", () => {
  expect(shouldEndEarly([t(true, 4), t(false, 4), t(false, 3), t(false, 3)], 4)).toBe(true);
});

test("wrong answers above the start level do not end early", () => {
  expect(shouldEndEarly([t(false, 5), t(false, 5), t(false, 4)], 4)).toBe(false);
});

test("fewer than 3 trials never ends early", () => {
  expect(shouldEndEarly([t(false, 1), t(false, 1)], 4)).toBe(false);
});
