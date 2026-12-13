import { describe, expect, it } from "vitest";
import { scribblePath, seeded } from "./scribble";

const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe("scribblePath", () => {
  it("is empty with no size", () => {
    expect(scribblePath(0, 10, 1)).toBe("");
  });
  it("gives the same scribble for the same seed and a different one for another seed", () => {
    expect(scribblePath(20, 20, 7)).toBe(scribblePath(20, 20, 7));
    expect(scribblePath(20, 20, 7)).not.toBe(scribblePath(20, 20, 8));
  });
  it("stays near the circle it draws (within about 25%)", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const v = numbers(scribblePath(100, 50, seed, 200, 100));
      for (let i = 0; i < v.length; i += 2) {
        const nx = (v[i] - 200) / 100, ny = (v[i + 1] - 100) / 50;
        const r = Math.hypot(nx, ny);
        expect(r).toBeGreaterThan(0.7);
        expect(r).toBeLessThan(1.3);
      }
    }
  });
});

describe("seeded", () => {
  it("returns numbers from 0 up to 1", () => {
    const r = seeded(3);
    for (let i = 0; i < 100; i++) {
      const x = r();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});
