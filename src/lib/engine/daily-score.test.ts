import { describe, expect, it } from "vitest";
import { DRILL_ORDER } from "@/lib/drills/registry";
import { dayScore, pointsFor } from "./daily-score";

describe("pointsFor", () => {
  it("scores an average adult about 500 on every skill", () => {
    expect(pointsFor("snap", 275)).toBe(500);
    expect(pointsFor("sprint", 40)).toBe(500);
    expect(pointsFor("typing", 52)).toBe(500);
    expect(pointsFor("chain", 9)).toBe(500);
    expect(pointsFor("pattern", 7)).toBe(500);
    expect(pointsFor("word-burst", 12)).toBe(500);
  });

  it("reaction time: lower is better, clamped at both ends", () => {
    expect(pointsFor("snap", 140)).toBe(1000);
    expect(pointsFor("snap", 100)).toBe(1000);
    expect(pointsFor("snap", 700)).toBe(0);
    expect(pointsFor("snap", 200)).toBeGreaterThan(pointsFor("snap", 300));
  });

  it("joins anchors with straight lines", () => {
    expect(pointsFor("sprint", 47.5)).toBe(600);
  });

  it("stays within 0–1000 for any input", () => {
    for (const d of DRILL_ORDER) {
      expect(pointsFor(d, -5)).toBe(d === "snap" ? 1000 : 0);
      expect(pointsFor(d, 1e6)).toBe(d === "snap" ? 0 : 1000);
    }
  });
});

describe("dayScore", () => {
  it("adds up the best three skills", () => {
    const s = dayScore([
      { drillId: "snap", score: 275 }, { drillId: "sprint", score: 70 },
      { drillId: "typing", score: 90 }, { drillId: "chain", score: 4 },
    ]);
    expect(s.total).toBe(2200);
    expect(s.counted.map((c) => c.drillId).sort()).toEqual(["snap", "sprint", "typing"]);
    expect(s.all).toHaveLength(4);
  });

  it("counts only the first run of a skill", () => {
    const s = dayScore([{ drillId: "sprint", score: 40 }, { drillId: "sprint", score: 90 }]);
    expect(s.total).toBe(500);
    expect(s.all).toHaveLength(1);
  });

  it("is 0 with nothing played", () => {
    expect(dayScore([]).total).toBe(0);
  });
});
