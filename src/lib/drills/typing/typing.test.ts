import { expect, test } from "vitest";
import { createRng } from "@/lib/random";
import { getLevelParams } from "@/lib/drills/registry";
import { charStates, keystrokes, pickWords, typingStats } from "./typing";

const WORDS = ["the", "be", "and", "of", "to", "a", "in", "have", "it", "you", "rare", "rarer"];

test("standard level is the top 200 words for 60 seconds", () => {
  expect(getLevelParams("typing", 3)).toMatchObject({ pool: 200, seconds: 60 });
});

test("words come only from the pool, and never the same twice in a row", () => {
  const out = pickWords(createRng(1), WORDS, 5, 500);
  expect(out).toHaveLength(500);
  expect(new Set(out).size).toBeLessThanOrEqual(5);
  expect(out.every((w) => WORDS.slice(0, 5).includes(w))).toBe(true);
  expect(out.some((w, i) => w === out[i - 1])).toBe(false);
});

test("letters: right, wrong, extra and still to type", () => {
  expect(charStates("word", "wx").map((c) => c.state)).toEqual(["correct", "wrong", "pending", "pending"]);
  expect(charStates("to", "tooo")).toEqual([
    { ch: "t", state: "correct" }, { ch: "o", state: "correct" }, { ch: "o", state: "extra" }, { ch: "o", state: "extra" },
  ]);
});

test("keystrokes: added letters count and are checked against the word; deleting is not a keystroke", () => {
  expect(keystrokes("", "t", "the")).toEqual({ total: 1, correct: 1 });
  expect(keystrokes("t", "tx", "the")).toEqual({ total: 1, correct: 0 });
  expect(keystrokes("tx", "t", "the")).toEqual({ total: 0, correct: 0 });
  // A phone replaced the word: the changed letters count.
  expect(keystrokes("teh", "the", "the")).toEqual({ total: 2, correct: 2 });
});

test("wpm counts only words typed exactly right (with their space); raw counts everything", () => {
  const done = [{ target: "the", typed: "the" }, { target: "and", typed: "adn" }, { target: "have", typed: "have" }];
  // Right: "the " (4) + "have " (5) + "yo" (2, right so far) = 11 chars in 6 s → 11 / 5 / 0.1 = 22 wpm.
  const s = typingStats(done, { target: "you", typed: "yo" }, { total: 12, correct: 10 }, 6000);
  expect(s.wpm).toBeCloseTo(22);
  // All: "the " + "adn " + "have " + "yo" = 15 chars → 30 raw.
  expect(s.raw).toBeCloseTo(30);
  expect(s.accuracy).toBeCloseTo(10 / 12);
  // A wrong start of the current word adds nothing to wpm.
  expect(typingStats([], { target: "you", typed: "yx" }, { total: 2, correct: 1 }, 6000).wpm).toBe(0);
  expect(typingStats([], null, { total: 0, correct: 0 }, 60000).accuracy).toBeNull();
});
