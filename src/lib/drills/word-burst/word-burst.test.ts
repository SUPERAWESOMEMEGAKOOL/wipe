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

test("score and accuracy: a repeated word is not counted, and does not count against accuracy", () => {
  let s = createWordBurst("a");
  for (const raw of ["ant", "an", "axq", "ant"]) s = submitWord(s, raw, isWord).state;
  // 2 accepted out of 3 real attempts (ant, an, axq); the second "ant" is only a repeat.
  expect(wordBurstScore(s)).toEqual({ score: 2, accuracy: 2 / 3 });
  expect(s.duplicates).toBe(1);
  expect(wordBurstScore(createWordBurst("a"))).toEqual({ score: 0, accuracy: null });
});

test("repeats alone do not lower accuracy", () => {
  let s = createWordBurst("a");
  s = submitWord(s, "ant", isWord).state;
  for (let i = 0; i < 5; i++) s = submitWord(s, "ant", isWord).state;
  expect(wordBurstScore(s)).toEqual({ score: 1, accuracy: 1 });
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

// ---- v1.1: word forms (AGID) and auto-submit ----
import { autoSubmitDecision, parseForms } from "./word-burst";

const forms = parseForms("poops poop\npooped poop\npooping poop\ncars car\n");
const baseOf = (w: string) => forms.get(w) ?? w;
const isP = (w: string) => ["poop", "poops", "pooped", "pooping", "pop"].includes(w);

test("parseForms reads 'inflected base' lines", () => {
  expect(forms.get("pooped")).toBe("poop");
  expect(forms.get("poop")).toBeUndefined();
});

test("poop, then poops or pooped, counts once and is shown as poop", () => {
  let s = createWordBurst("p");
  const first = submitWord(s, "poop", isP, baseOf);
  s = first.state;
  expect(first).toMatchObject({ outcome: "accepted", shown: "poop" });
  const second = submitWord(s, "Poops", isP, baseOf);
  expect(second).toMatchObject({ outcome: "duplicate", shown: "poop" });
  const third = submitWord(second.state, "pooped", isP, baseOf);
  expect(third).toMatchObject({ outcome: "duplicate", shown: "poop" });
  expect(third.state.accepted).toEqual(["poop"]);
});

test("an inflected form typed first is stored as its base form", () => {
  const r = submitWord(createWordBurst("p"), "pooping", isP, baseOf);
  expect(r).toMatchObject({ outcome: "accepted", shown: "poop" });
  expect(submitWord(r.state, "poop", isP, baseOf).outcome).toBe("duplicate");
});

test("a word with no listed base form stays itself (e.g. went is not merged into go)", () => {
  const isW = (w: string) => w === "went";
  expect(submitWord(createWordBurst("w"), "went", isW, baseOf)).toMatchObject({ outcome: "accepted", shown: "went" });
});

const sorted = ["car", "care", "cared", "carpet", "zebra", "zebras"].sort();
test("autoSubmitDecision: now when no longer word starts with the input", () => {
  expect(autoSubmitDecision("carpet", sorted)).toBe("now");
  expect(autoSubmitDecision("zebras", sorted)).toBe("now");
});
test("autoSubmitDecision: wait when the input is a word but a longer word starts with it", () => {
  expect(autoSubmitDecision("car", sorted)).toBe("wait");
  expect(autoSubmitDecision("zebra", sorted)).toBe("wait");
});
test("autoSubmitDecision: no while the input is still the start of some word", () => {
  expect(autoSubmitDecision("carp", sorted)).toBe("no");
  expect(autoSubmitDecision("c", sorted)).toBe("no");
  expect(autoSubmitDecision("", sorted)).toBe("no");
  expect(autoSubmitDecision(" CARPET ", sorted)).toBe("now");
});

test("autoSubmitDecision: dead-end as soon as no word can start with the input", () => {
  expect(autoSubmitDecision("xq", sorted)).toBe("dead-end");
  expect(autoSubmitDecision("carx", sorted)).toBe("dead-end");
  expect(autoSubmitDecision("carpets", sorted)).toBe("dead-end");
  expect(autoSubmitDecision("b", sorted)).toBe("dead-end"); // wrong first letter
});

test("autoSubmitDecision: no need to wait when the only longer words are forms of the same word", () => {
  const forms = new Map([["zebras", "zebra"], ["cared", "care"]]);
  const base = (w: string) => forms.get(w) ?? w;
  expect(autoSubmitDecision("zebra", sorted, base)).toBe("now"); // zebras counts as zebra anyway
  expect(autoSubmitDecision("care", sorted, base)).toBe("now");
  expect(autoSubmitDecision("car", sorted, base)).toBe("wait"); // carpet is a different word
});

import { idleDelayMs, IDLE_DELAY } from "./word-burst";

test("the wait before sending a word that could still grow follows the user's typing speed", () => {
  expect(idleDelayMs([])).toBe(IDLE_DELAY.start);
  expect(idleDelayMs([120, 130, 110])).toBe(IDLE_DELAY.start); // too few keys to judge yet
  expect(idleDelayMs([120, 130, 110, 125, 115, 120])).toBe(300); // fast: 2.5 × 120 ms
  expect(idleDelayMs([200, 220, 180, 210, 190, 200])).toBe(500);
  expect(idleDelayMs(Array(10).fill(60))).toBe(IDLE_DELAY.min); // never shorter than the minimum
  expect(idleDelayMs(Array(10).fill(400))).toBe(IDLE_DELAY.max); // slow typists: never longer than before
  // Pauses to think of the next word are not typing speed.
  expect(idleDelayMs([120, 130, 3000, 110, 125, 2500, 115, 120])).toBe(300);
});

test("the daily letter rotates through easy letters and is never the baseline letter", async () => {
  const { DAILY_LETTERS, dailyLetter } = await import("./word-burst");
  expect(DAILY_LETTERS).toEqual(["S", "C", "B", "T", "M"]);
  const seen = new Set<string>();
  for (let d = 20261201; d <= 20261231; d++) {
    const l = dailyLetter(d);
    expect(l).not.toBe(BASELINE_LETTER);
    expect(DAILY_LETTERS).toContain(l);
    seen.add(l);
  }
  expect(seen.size).toBe(5);
});

test("while typing, only a real word is sent; a misspelling waits for Space or Enter", async () => {
  const { whileTyping } = await import("./word-burst");
  const sorted = ["pop", "pops", "potato", "potatoes"];
  const baseOf = (w: string) => ({ pops: "pop", potatoes: "potato" })[w] ?? w;
  expect(whileTyping("potato", sorted, baseOf)).toBe("send"); // nothing longer but its own forms
  expect(whileTyping("pop", sorted, baseOf)).toBe("send");
  expect(whileTyping("po", sorted, baseOf)).toBe("keep");
  expect(whileTyping("potatx", sorted, baseOf)).toBe("keep"); // misspelled: not wrong until submitted
  expect(whileTyping("q", sorted, baseOf)).toBe("keep");
});
