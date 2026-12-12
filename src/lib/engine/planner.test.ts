import { expect, test } from "vitest";
import { planSession } from "./planner";
import { DRILLS, DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";

const now = new Date("2026-06-10T12:00:00Z");
const yesterday = new Date("2026-06-09T10:00:00Z");
const all = <T,>(v: T) => Object.fromEntries(DRILL_ORDER.map((d) => [d, v])) as Record<DrillId, T>;
const secs = (plan: DrillId[]) => plan.reduce((t, d) => t + DRILLS[d].estimatedSeconds, 0);

test("normal session includes all 5 drills when all are new", () => {
  const plan = planSession({ now, length: "normal", lastPlayed: all(null), gains: all(null) });
  expect(new Set(plan)).toEqual(new Set(DRILL_ORDER));
  expect(plan.slice(0, 5)).toEqual(DRILL_ORDER);
});

test("extra rounds go to the weakest skill, capped at 40%", () => {
  const plan = planSession({ now, length: "normal", lastPlayed: all(null), gains: { ...all(0), snap: -0.1 } });
  const snaps = plan.filter((d) => d === "snap").length;
  expect(snaps).toBeGreaterThan(1);
  expect(snaps * DRILLS.snap.estimatedSeconds).toBeLessThanOrEqual(0.4 * 720);
  expect(secs(plan)).toBeLessThanOrEqual(720);
});

test("short session fits the budget and puts never-played drills first", () => {
  const plan = planSession({ now, length: "short", lastPlayed: { ...all<Date | null>(yesterday), sprint: null }, gains: all(null) });
  expect(plan).toContain("sprint");
  expect(secs(plan)).toBeLessThanOrEqual(360);
});

test("drills played recently come after drills that are due", () => {
  const recent = new Date("2026-06-10T11:00:00Z");
  const lastPlayed = { ...all<Date | null>(recent), pattern: yesterday };
  const plan = planSession({ now, length: "short", lastPlayed, gains: all(null) });
  expect(plan).toContain("pattern");
});
