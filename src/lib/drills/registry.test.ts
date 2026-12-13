import { describe, expect, test } from "vitest";
import { DRILLS, DRILL_ORDER, getDrill, getLevelParams } from "./registry";

describe("drill registry", () => {
  test("has the six drills in order", () => {
    expect(DRILL_ORDER).toEqual(["chain", "pattern", "word-burst", "snap", "sprint", "typing"]);
    for (const id of DRILL_ORDER) expect(getDrill(id).id).toBe(id);
  });

  test.each(DRILL_ORDER)("%s: levels are contiguous 1..N", (id) => {
    const levels = DRILLS[id].table.levels.map((l) => l.level);
    expect(levels).toEqual(levels.map((_, i) => i + 1));
  });

  test.each(DRILL_ORDER)("%s: standard level exists", (id) => {
    const t = DRILLS[id].table;
    expect(t.levels.some((l) => l.level === t.standardLevel)).toBe(true);
  });

  test.each(DRILL_ORDER)("%s: startFromBaseline is sorted and targets real levels", (id) => {
    const t = DRILLS[id].table;
    const thresholds = t.startFromBaseline.map((s) => s.atLeast);
    expect(thresholds).toEqual([...thresholds].sort((a, b) => a - b));
    for (const s of t.startFromBaseline) expect(t.levels.some((l) => l.level === s.level)).toBe(true);
  });

  test("sprint level 5 is the Zetamac defaults", () => {
    expect(getLevelParams("sprint", 5)).toMatchObject({
      ops: ["+", "-", "*", "/"], addMin: 2, addMax: 100, mulAMax: 12, mulBMax: 100, seconds: 120,
    });
    expect(DRILLS.sprint.table.standardLevel).toBe(5);
  });

  test("getLevelParams clamps to the table", () => {
    expect(getLevelParams<{ level: number }>("chain", 99).level).toBe(12);
    expect(getLevelParams<{ level: number }>("chain", 0).level).toBe(1);
  });

  test("chain length is level + 1", () => {
    expect(getLevelParams<{ length: number }>("chain", 1).length).toBe(2);
    expect(getLevelParams<{ length: number }>("chain", 12).length).toBe(13);
  });

  test("snap is lower-is-better, others higher", () => {
    expect(DRILLS.snap.higherIsBetter).toBe(false);
    expect(DRILLS.sprint.higherIsBetter).toBe(true);
  });
});
