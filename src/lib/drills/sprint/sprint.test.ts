import { expect, test } from "vitest";
import { generateProblem, isAnswerComplete, type SprintParams } from "./sprint";
import { getLevelParams } from "../registry";
import { createRng } from "@/lib/random";

const zetamac = getLevelParams<SprintParams>("sprint", 5);

test("every answer is a positive whole number", () => {
  const rng = createRng(1);
  for (let i = 0; i < 2000; i++) {
    const p = generateProblem(rng, zetamac);
    expect(Number.isInteger(p.answer)).toBe(true);
    expect(p.answer).toBeGreaterThan(0);
  }
});

test("operands follow the Zetamac ranges", () => {
  const rng = createRng(2);
  for (let i = 0; i < 2000; i++) {
    const p = generateProblem(rng, zetamac);
    const [a, b] = p.text.split(/ [+−×÷] /).map(Number);
    if (p.op === "+") {
      expect(a).toBeGreaterThanOrEqual(2); expect(a).toBeLessThanOrEqual(100);
      expect(b).toBeGreaterThanOrEqual(2); expect(b).toBeLessThanOrEqual(100);
      expect(p.answer).toBe(a + b);
    }
    if (p.op === "-") {
      expect(p.answer).toBe(a - b);
      expect(p.answer).toBeGreaterThanOrEqual(2); expect(p.answer).toBeLessThanOrEqual(100);
    }
    if (p.op === "*") {
      expect(a).toBeGreaterThanOrEqual(2); expect(a).toBeLessThanOrEqual(12);
      expect(b).toBeLessThanOrEqual(100);
      expect(p.answer).toBe(a * b);
    }
    if (p.op === "/") {
      expect(b).toBeGreaterThanOrEqual(2); expect(b).toBeLessThanOrEqual(12);
      expect(p.answer * b).toBe(a);
    }
  }
});

test("all four operations appear", () => {
  const rng = createRng(3);
  const ops = new Set(Array.from({ length: 200 }, () => generateProblem(rng, zetamac).op));
  expect(ops).toEqual(new Set(["+", "-", "*", "/"]));
});

test("partial input does not advance, full answer does", () => {
  expect(isAnswerComplete("1", 12)).toBe(false);
  expect(isAnswerComplete(" 12 ", 12)).toBe(true);
  expect(isAnswerComplete("012", 12)).toBe(false);
});

import { isWrongEntry, sprintAccuracy } from "./sprint";

test("a wrong entry is a full-length answer that does not match", () => {
  expect(isWrongEntry("4", 42)).toBe(false); // still typing
  expect(isWrongEntry("45", 42)).toBe(true);
  expect(isWrongEntry("421", 42)).toBe(true);
  expect(isWrongEntry("42", 42)).toBe(false);
  expect(isWrongEntry(" ", 42)).toBe(false);
  expect(isWrongEntry("9", 7)).toBe(true);
});

test("sprint accuracy is correct answers out of correct + wrong entries", () => {
  expect(sprintAccuracy(6, 4)).toBe(0.6);
  expect(sprintAccuracy(10, 0)).toBe(1);
  expect(sprintAccuracy(0, 0)).toBeNull();
});
