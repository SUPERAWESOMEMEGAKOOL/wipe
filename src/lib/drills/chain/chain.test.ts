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

test("span test ends after 2 misses at the same length", () => {
  let s = createSpanTest();
  for (let i = 0; i < 4; i++) s = recordSpanAttempt(s, true);
  s = recordSpanAttempt(s, false);
  expect(s.done).toBe(false);
  s = recordSpanAttempt(s, false);
  expect(s).toMatchObject({ done: true, longestCorrect: 4 });
});

test("a miss followed by a success continues", () => {
  let s = createSpanTest();
  s = recordSpanAttempt(s, true);
  s = recordSpanAttempt(s, false);
  s = recordSpanAttempt(s, true);
  expect(s).toMatchObject({ length: 3, missesAtLength: 0, longestCorrect: 2, done: false });
});
