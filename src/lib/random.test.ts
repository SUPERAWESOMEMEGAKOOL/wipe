import { describe, expect, test } from "vitest";
import { createRng, pick, randInt, shuffle } from "./random";

describe("random", () => {
  test("same seed gives same sequence", () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  test("values are in [0, 1)", () => {
    const r = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const x = r();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  test("randInt stays in range inclusive", () => {
    const r = createRng(1);
    const xs = Array.from({ length: 1000 }, () => randInt(r, 2, 4));
    expect(new Set(xs)).toEqual(new Set([2, 3, 4]));
  });

  test("pick returns an item from the list", () => {
    const r = createRng(5);
    for (let i = 0; i < 100; i++) expect(["a", "b", "c"]).toContain(pick(r, ["a", "b", "c"]));
  });

  test("shuffle keeps items and does not mutate", () => {
    const src = [1, 2, 3, 4];
    const out = shuffle(createRng(3), src);
    expect(src).toEqual([1, 2, 3, 4]);
    expect([...out].sort()).toEqual([1, 2, 3, 4]);
  });
});
