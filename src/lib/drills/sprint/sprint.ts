import { pick, randInt, type Rng } from "@/lib/random";

export type SprintOp = "+" | "-" | "*" | "/";
export type SprintParams = {
  ops: SprintOp[];
  addMin: number;
  addMax: number;
  mulAMax: number;
  mulBMax: number;
  seconds: number;
};
export interface Problem {
  text: string;
  answer: number;
  op: SprintOp;
}

/**
 * Zetamac-style problems. Subtraction is addition in reverse and division is
 * multiplication in reverse, so every answer is a positive whole number.
 */
export function generateProblem(rng: Rng, p: SprintParams): Problem {
  const op = pick(rng, p.ops);
  if (op === "+" || op === "-") {
    const a = randInt(rng, p.addMin, p.addMax);
    const b = randInt(rng, p.addMin, p.addMax);
    return op === "+"
      ? { op, text: `${a} + ${b}`, answer: a + b }
      : { op, text: `${a + b} − ${a}`, answer: b };
  }
  const a = randInt(rng, 2, p.mulAMax);
  const b = randInt(rng, p.addMin, p.mulBMax);
  return op === "*"
    ? { op, text: `${a} × ${b}`, answer: a * b }
    : { op, text: `${a * b} ÷ ${a}`, answer: b };
}

/** True when the typed input is exactly the answer (spaces around it are ignored). */
export function isAnswerComplete(input: string, answer: number): boolean {
  return input.trim() === String(answer);
}
