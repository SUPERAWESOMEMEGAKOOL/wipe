import { describe, expect, it } from "vitest";
import { ARITHMETIC_TIPS, countUp, plus, roundUp, split } from "./arithmetic-guide";
import { isCorrect, nextRound, solveStep, startSteps } from "./step-task";

const last = <T,>(xs: readonly T[]) => xs[xs.length - 1];

describe("arithmetic steps", () => {
  it("add tens, then ones: 47 + 38 → 40 + 30, 7 + 8, 70 + 15", () => {
    expect(plus(47, 38).map((s) => [s.q, s.a])).toEqual([["40 + 30 =", 70], ["7 + 8 =", 15], ["70 + 15 =", 85]]);
  });
  it("round up, then take back: 47 + 39 → 47 + 40, 87 − 1", () => {
    expect(roundUp(47, 39).map((s) => [s.q, s.a])).toEqual([["47 + 40 =", 87], ["87 − 1 =", 86]]);
  });
  it("count up: 92 − 57 → 57 to 60 is 3, 60 to 92 is 32, 3 + 32", () => {
    expect(countUp(92, 57).map((s) => s.a)).toEqual([3, 32, 35]);
  });
  it("split to multiply: 14 × 7 → 10 × 7, 4 × 7, 70 + 28", () => {
    expect(split(14, 7).map((s) => [s.q, s.a])).toEqual([["10 × 7 =", 70], ["4 × 7 =", 28], ["70 + 28 =", 98]]);
  });
  it("every problem's last step lands on its answer", () => {
    for (const tip of ARITHMETIC_TIPS) for (const r of tip.rounds) expect(last(r.steps).a).toBe(r.result);
  });
});

describe("step task", () => {
  const tip = { rounds: [{ steps: [{ a: 1 }, { a: 2 }] }, { steps: [{ a: 3 }] }] };

  it("reveals one step at a time and marks a problem finished after its last step", () => {
    let p = startSteps();
    p = solveStep(tip, p);
    expect(p).toMatchObject({ round: 0, step: 1, roundDone: false, done: false });
    p = solveStep(tip, p);
    expect(p).toMatchObject({ round: 0, step: 2, roundDone: true, done: false });
  });
  it("moves to the next problem, and is done after the last one", () => {
    let p = nextRound(tip, solveStep(tip, solveStep(tip, startSteps())));
    expect(p).toMatchObject({ round: 1, step: 0, roundDone: false });
    p = solveStep(tip, p);
    expect(p).toMatchObject({ round: 1, roundDone: true, done: true });
  });
  it("accepts only the exact number typed", () => {
    expect(isCorrect("70", 70)).toBe(true);
    expect(isCorrect("7", 70)).toBe(false);
    expect(isCorrect("", 0)).toBe(false);
    expect(isCorrect("070", 70)).toBe(false);
  });
});
