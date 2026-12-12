import { expect, test } from "vitest";
import { BASELINE_LETTER, LETTER_TIERS, createWordBurst, normaliseWord, pickLetter, submitWord, wordBurstScore } from "./word-burst";
import { createRng } from "@/lib/random";

const isWord = (w: string) => ["apple", "ant", "an"].includes(w);

test("input variants are one word; wrong letters and non-words are rejected", () => {
  let s = createWordBurst("A");
  const outcomes: (string | null)[] = [];
  for (const raw of ["Apple", " apple ", "APPLE", "banana", "a", "axq"]) {
    const r = submitWord(s, raw, isWord);
    s = r.state;
    outcomes.push(r.outcome);
  }
  expect(outcomes).toEqual(["accepted", "duplicate", "duplicate", "wrong-letter", "too-short", "not-a-word"]);
  expect(s.accepted).toEqual(["apple"]);
  expect(s.submissions).toBe(6);
});

test("empty input is ignored", () => {
  const r = submitWord(createWordBurst("A"), "   ", isWord);
  expect(r.state.submissions).toBe(0);
});

test("score and accuracy", () => {
  let s = createWordBurst("a");
  for (const raw of ["ant", "an", "axq", "ant"]) s = submitWord(s, raw, isWord).state;
  expect(wordBurstScore(s)).toEqual({ score: 2, accuracy: 0.5 });
  expect(wordBurstScore(createWordBurst("a"))).toEqual({ score: 0, accuracy: null });
});

test("normaliseWord", () => {
  expect(normaliseWord("  HeLLo ")).toBe("hello");
});

test("pickLetter returns a letter from the tier", () => {
  const rng = createRng(3);
  for (let i = 0; i < 50; i++) expect(LETTER_TIERS[4]).toContain(pickLetter(rng, 4));
  expect(BASELINE_LETTER).toBe("P");
});

test("training never uses the baseline letter", () => {
  const rng = createRng(11);
  for (let i = 0; i < 500; i++) expect(pickLetter(rng, 1)).not.toBe(BASELINE_LETTER);
});
