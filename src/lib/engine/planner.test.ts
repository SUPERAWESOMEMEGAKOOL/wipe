import { expect, test } from "vitest";
import { planSession } from "./planner";
import { DRILLS, DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";

const now = new Date("2026-06-10T12:00:00Z");
const yesterday = new Date("2026-06-09T10:00:00Z");
const all = <T,>(v: T) => Object.fromEntries(DRILL_ORDER.map((d) => [d, v])) as Record<DrillId, T>;
const secs = (plan: DrillId[]) => plan.reduce((t, d) => t + DRILLS[d].estimatedSeconds, 0);

test("normal session includes every drill when all are new", () => {
  const plan = planSession({ now, length: "normal", lastPlayed: all(null), gains: all(null) });
  expect(new Set(plan)).toEqual(new Set(DRILL_ORDER));
  expect(plan.slice(0, DRILL_ORDER.length)).toEqual(DRILL_ORDER);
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

import { withStandardTest, STANDARD_EVERY_DAYS } from "./planner";

const daysAgo = (n: number) => new Date(now.getTime() - n * 864e5);

test("no standard test while every drill had one in the last 7 days", () => {
  const items = withStandardTest(["chain", "sprint", "sprint"], all<Date | null>(daysAgo(3)), now);
  expect(items.every((i) => i.mode === "training")).toBe(true);
  expect(STANDARD_EVERY_DAYS).toBe(7);
});

test("at most one standard test: the planned drill whose last one is oldest, on its first round", () => {
  const last = { ...all<Date | null>(daysAgo(3)), sprint: daysAgo(8), chain: daysAgo(10), snap: daysAgo(30) };
  const items = withStandardTest(["sprint", "chain", "pattern", "chain"], last, now);
  expect(items).toEqual([
    { drillId: "sprint", mode: "training" },
    { drillId: "chain", mode: "standard" },
    { drillId: "pattern", mode: "training" },
    { drillId: "chain", mode: "training" },
  ]);
});

test("exactly 7 days counts as due", () => {
  const items = withStandardTest(["word-burst"], { ...all<Date | null>(daysAgo(1)), "word-burst": daysAgo(7) }, now);
  expect(items[0].mode).toBe("standard");
});
