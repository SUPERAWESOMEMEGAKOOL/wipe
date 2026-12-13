import { expect, test } from "vitest";
import { checkResponse, createSpanTest, generateSequence, recordSpanAttempt } from "./chain";
import { createRng } from "@/lib/random";

test("sequence has the right length, valid tiles and no immediate repeats", () => {
  const rng = createRng(9);
  for (let i = 0; i < 200; i++) {
    const s = generateSequence(rng, 8, 3);
    expect(s).toHaveLength(8);
    s.forEach((t, j) => {
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThan(9);
      if (j > 0) expect(t).not.toBe(s[j - 1]);
    });
  }
});

test("checkResponse", () => {
  expect(checkResponse([1, 2, 3], [1, 2])).toBe("incomplete");
  expect(checkResponse([1, 2, 3], [1, 3])).toBe("wrong");
  expect(checkResponse([1, 2, 3], [1, 2, 3])).toBe("correct");
});

test("span test ends at the first mistake", () => {
  let s = createSpanTest();
  for (let i = 0; i < 4; i++) s = recordSpanAttempt(s, true);
  s = recordSpanAttempt(s, false);
  expect(s).toMatchObject({ done: true, longestCorrect: 4 });
});

test("a first-try mistake gives a span of 0", () => {
  expect(recordSpanAttempt(createSpanTest(), false)).toMatchObject({ done: true, longestCorrect: 0 });
});
