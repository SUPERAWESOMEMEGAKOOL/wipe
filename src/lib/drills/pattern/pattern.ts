import { pick, randInt, shuffle, createRng, type Rng } from "@/lib/random";
import { getLevelParams } from "../registry";

export type Shape = "circle" | "square" | "triangle" | "diamond";
export type Colour = "red" | "blue" | "green" | "yellow";
export type Size = "small" | "medium" | "large";
export interface Tile {
  shape: Shape;
  colour: Colour;
  count: 1 | 2 | 3;
  size: Size;
}
export type PatternParams = { rules: number; similarity: "low" | "high"; options: number };
export interface Puzzle {
  /** 9 cells, row by row. Cell 8 (bottom right) is the missing one. */
  grid: (Tile | null)[];
  options: Tile[];
  answerIndex: number;
  /** One rule per attribute, e.g. "shape:row" or "size:constant". */
  rules: string[];
}

export const ATTRIBUTES = ["shape", "colour", "count", "size"] as const;
type Attr = (typeof ATTRIBUTES)[number];
type RuleType = "row" | "column" | "distribution";

const DOMAIN: Record<Attr, readonly (string | number)[]> = {
  shape: ["circle", "square", "triangle", "diamond"],
  colour: ["red", "blue", "green", "yellow"],
  count: [1, 2, 3],
  size: ["small", "medium", "large"],
};

const sameTile = (a: Tile, b: Tile) => ATTRIBUTES.every((k) => a[k] === b[k]);
const diffCount = (a: Tile, b: Tile) => ATTRIBUTES.filter((k) => a[k] !== b[k]).length;

/** Value of one attribute at (row, col) under a rule, using three values v. */
function valueAt(type: RuleType | "constant", v: (string | number)[], r: number, c: number, shift: number) {
  switch (type) {
    case "constant": return v[0];
    case "row": return v[r];
    case "column": return v[c];
    case "distribution": return v[(c + shift * r) % 3];
  }
}

function randomTile(rng: Rng): Tile {
  return Object.fromEntries(ATTRIBUTES.map((k) => [k, pick(rng, DOMAIN[k])])) as unknown as Tile;
}

/** Answer with exactly one attribute changed. */
function nearMiss(rng: Rng, answer: Tile): Tile {
  const k = pick(rng, ATTRIBUTES);
  const value = pick(rng, DOMAIN[k].filter((x) => x !== answer[k]));
  return { ...answer, [k]: value } as Tile;
}

/**
 * Builds a 3×3 matrix puzzle. `rules` attributes vary by a rule (row, column or
 * distribution); the rest stay constant. Any tile other than the answer breaks a rule.
 */
export function generatePuzzle(rng: Rng, p: PatternParams): Puzzle {
  const varying = new Set(shuffle(rng, ATTRIBUTES).slice(0, p.rules));
  const plan = ATTRIBUTES.map((attr) => {
    const type: RuleType | "constant" = varying.has(attr) ? pick(rng, ["row", "column", "distribution"] as const) : "constant";
    return { attr, type, values: shuffle(rng, DOMAIN[attr]).slice(0, 3), shift: randInt(rng, 1, 2) };
  });

  const cells: Tile[] = Array.from({ length: 9 }, (_, i) =>
    Object.fromEntries(plan.map((a) => [a.attr, valueAt(a.type, a.values, Math.floor(i / 3), i % 3, a.shift)])) as unknown as Tile,
  );
  const answer = cells[8];

  const distractors: Tile[] = [];
  let guard = 0;
  while (distractors.length < p.options - 1 && guard++ < 1000) {
    const d = p.similarity === "high" ? nearMiss(rng, answer) : randomTile(rng);
    if (p.similarity === "low" && diffCount(d, answer) < 2) continue;
    if (sameTile(d, answer) || distractors.some((x) => sameTile(x, d))) continue;
    distractors.push(d);
  }

  const options = shuffle(rng, [answer, ...distractors]);
  return {
    grid: [...cells.slice(0, 8), null],
    options,
    answerIndex: options.indexOf(answer),
    rules: plan.map((a) => `${a.attr}:${a.type}`),
  };
}

export const BASELINE_SEED = 20261213;
const BASELINE_LEVELS = [1, 1, 1, 3, 3, 3, 5, 5, 5, 7, 7, 7];

/** The fixed 12-item baseline set: identical for every user and every checkpoint. */
export function baselinePuzzles(): Puzzle[] {
  const rng = createRng(BASELINE_SEED);
  return BASELINE_LEVELS.map((level) => generatePuzzle(rng, getLevelParams<PatternParams>("pattern", level)));
}
