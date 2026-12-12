import { describe, expect, test } from "vitest";
import { ATTRIBUTES, baselinePuzzles, generatePuzzle, type PatternParams, type Tile } from "./pattern";
import { getLevelParams } from "../registry";
import { createRng } from "@/lib/random";

type Attr = (typeof ATTRIBUTES)[number];
const at = (g: Tile[], r: number, c: number) => g[r * 3 + c];
const distinct = <T,>(xs: T[]) => new Set(xs).size === xs.length;

/** True when the completed grid follows the rule for one attribute. */
function followsRule(g: Tile[], attr: Attr, type: string): boolean {
  const v = (r: number, c: number) => at(g, r, c)[attr];
  const rows = [0, 1, 2].map((r) => [0, 1, 2].map((c) => v(r, c)));
  const cols = [0, 1, 2].map((c) => [0, 1, 2].map((r) => v(r, c)));
  const allSame = (xs: unknown[]) => xs.every((x) => x === xs[0]);
  switch (type) {
    case "constant": return allSame(rows.flat());
    case "row": return rows.every(allSame) && distinct(rows.map((r) => r[0]));
    case "column": return cols.every(allSame) && distinct(cols.map((c) => c[0]));
    case "distribution": {
      // Every row is the same set of 3 values, in a different order (a Latin square).
      const set = [...rows[0]].sort().join();
      return rows.every((r) => distinct(r) && [...r].sort().join() === set) && cols.every(distinct);
    }
    default: return false;
  }
}

function checkRules(grid: (Tile | null)[], tile: Tile, rules: string[]): boolean {
  const g = [...grid.slice(0, 8), tile] as Tile[];
  return rules.every((r) => {
    const [attr, type] = r.split(":");
    return followsRule(g, attr as Attr, type);
  });
}

const sameTile = (a: Tile, b: Tile) => ATTRIBUTES.every((k) => a[k] === b[k]);
const diffCount = (a: Tile, b: Tile) => ATTRIBUTES.filter((k) => a[k] !== b[k]).length;

describe.each([1, 2, 3, 4, 5, 6, 7, 8])("level %i", (level) => {
  const params = getLevelParams<PatternParams>("pattern", level);
  const rng = createRng(level * 101);
  const puzzles = Array.from({ length: 200 }, () => generatePuzzle(rng, params));

  test("grid has 9 cells with the last one missing", () => {
    for (const p of puzzles) {
      expect(p.grid).toHaveLength(9);
      expect(p.grid[8]).toBeNull();
      expect(p.grid.slice(0, 8).every((t) => t !== null)).toBe(true);
    }
  });

  test("number of varying rules matches the level", () => {
    for (const p of puzzles) expect(p.rules.filter((r) => !r.endsWith(":constant"))).toHaveLength(params.rules);
  });

  test("options are distinct and only the answer follows every rule", () => {
    for (const p of puzzles) {
      expect(p.options).toHaveLength(params.options);
      for (let i = 0; i < p.options.length; i++)
        for (let j = i + 1; j < p.options.length; j++) expect(sameTile(p.options[i], p.options[j])).toBe(false);
      expect(checkRules(p.grid, p.options[p.answerIndex], p.rules)).toBe(true);
      p.options.forEach((o, i) => { if (i !== p.answerIndex) expect(checkRules(p.grid, o, p.rules)).toBe(false); });
    }
  });

  test("distractor similarity", () => {
    for (const p of puzzles) {
      const answer = p.options[p.answerIndex];
      p.options.forEach((o, i) => {
        if (i === p.answerIndex) return;
        if (params.similarity === "high") expect(diffCount(o, answer)).toBe(1);
        else expect(diffCount(o, answer)).toBeGreaterThanOrEqual(2);
      });
    }
  });
});

test("answer position varies", () => {
  const rng = createRng(77);
  const positions = new Set(Array.from({ length: 100 }, () => generatePuzzle(rng, getLevelParams<PatternParams>("pattern", 1)).answerIndex));
  expect(positions.size).toBeGreaterThan(2);
});

test("baseline set is fixed and has 12 puzzles", () => {
  const a = baselinePuzzles();
  expect(a).toHaveLength(12);
  expect(baselinePuzzles()).toEqual(a);
});
