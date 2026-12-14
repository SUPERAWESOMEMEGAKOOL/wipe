import { describe, expect, it } from "vitest";
import { chunks, GRID_TIPS, keypadTile, PALACE, tap } from "./memory-guide";

describe("memory guide", () => {
  it("splits a sequence into groups of three", () => {
    expect(chunks([6, 3, 0, 1, 2, 5, 8, 7, 4])).toEqual([[6, 3, 0], [1, 2, 5], [8, 7, 4]]);
    expect(chunks([0, 1, 4, 8])).toEqual([[0, 1, 4], [8]]);
  });

  it("maps keys 1–9 to tiles like a phone keypad (1 top left, 9 bottom right)", () => {
    expect(keypadTile("1")).toBe(0);
    expect(keypadTile("9")).toBe(8);
    expect(keypadTile("0")).toBeNull();
    expect(keypadTile("a")).toBeNull();
  });

  it("checks taps in order: on, a miss, or done after the last tile", () => {
    const seq = [0, 4, 8];
    expect(tap(seq, 0, 0)).toBe("next");
    expect(tap(seq, 1, 5)).toBe("miss");
    expect(tap(seq, 2, 8)).toBe("done");
  });

  it("uses only tiles on the 3×3 grid, never the same tile twice in a row", () => {
    for (const tip of GRID_TIPS) {
      for (const seq of tip.rounds) {
        for (const t of seq) expect(t >= 0 && t <= 8).toBe(true);
        for (let k = 1; k < seq.length; k++) expect(seq[k]).not.toBe(seq[k - 1]);
      }
    }
  });

  it("puts one item in each room of the palace", () => {
    expect(PALACE.items).toHaveLength(PALACE.rooms.length);
  });
});
