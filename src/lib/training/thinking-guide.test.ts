import { describe, expect, it } from "vitest";
import { BASELINE_ITEMS, PRACTICE_ITEM, levelOf, trainingPool } from "@/lib/drills/pattern/pattern";
import { CLOCK_ITEMS, COLUMN_PUZZLES, FEATURES, OPTION_ORDER, PICTURE_ITEMS, ROW_PUZZLES, RULE_OUT_ITEMS, pickFeature } from "./thinking-guide";

const allItems = [...ROW_PUZZLES.map((p) => p.item), ...COLUMN_PUZZLES.map((p) => p.item), ...PICTURE_ITEMS, ...RULE_OUT_ITEMS, ...CLOCK_ITEMS];

describe("thinking guide", () => {
  it("uses only training-pool puzzles: never the baseline or practice ones", () => {
    for (const item of allItems) {
      expect(BASELINE_ITEMS).not.toContain(item);
      expect(item).not.toBe(PRACTICE_ITEM);
      expect(trainingPool(levelOf(item))).toContain(item);
    }
  });

  it("shows each puzzle's four options in a fixed shuffled order", () => {
    for (const item of allItems) expect([...OPTION_ORDER[item]].sort()).toEqual([1, 2, 3, 4]);
  });

  it("names only real features for each row and column puzzle", () => {
    for (const p of [...ROW_PUZZLES, ...COLUMN_PUZZLES]) {
      expect(p.changes.length).toBeGreaterThan(0);
      for (const f of p.changes) expect(FEATURES).toContain(f);
    }
  });

  it("takes feature picks: a wrong one is refused, the last right one completes", () => {
    const want = ["Shape", "Colour"] as const;
    expect(pickFeature(want, [], "Size")).toBe("no");
    expect(pickFeature(want, [], "Nothing")).toBe("no");
    expect(pickFeature(want, [], "Colour")).toBe("more");
    expect(pickFeature(want, ["Colour"], "Shape")).toBe("complete");
  });
});
