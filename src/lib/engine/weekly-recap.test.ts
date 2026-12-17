import { expect, test } from "vitest";
import type { TestResult } from "@/lib/db/types";
import { DRILL_ORDER } from "@/lib/drills/registry";
import { baselineFinishedAt, recapDue, RECAP, seededFraction } from "./weekly-recap";

const DAY = 86_400_000;
const base = new Date("2026-01-01T10:00:00Z");
const at = (days: number) => new Date(base.getTime() + days * DAY);

const due = (p: Partial<Parameters<typeof recapDue>[0]>) =>
  recapDue({ baselineAt: base, now: at(10), lastShownAt: null, seed: "user-1", enabled: true, checkpointDue: false, lastCheckpointAt: null, ...p });

/** The moment week n's look back becomes due for this seed. */
const moment = (seed: string, week: number) =>
  new Date(Math.ceil(base.getTime() + week * RECAP.weekMs + seededFraction(`${seed}:${week}`) * RECAP.windowMs));

test("seeded fraction is stable and in [0, 1)", () => {
  expect(seededFraction("a")).toBe(seededFraction("a"));
  expect(seededFraction("a")).not.toBe(seededFraction("b"));
  for (const s of ["", "x", "user-1:3", "a long seed string"]) {
    expect(seededFraction(s)).toBeGreaterThanOrEqual(0);
    expect(seededFraction(s)).toBeLessThan(1);
  }
});

test("never in the first week after the baseline", () => {
  expect(due({ now: at(6.9) })).toBe(false);
});

test("shows from this week's random moment, within the first 5 days of the week", () => {
  const m = moment("user-1", 1);
  expect(m.getTime()).toBeGreaterThanOrEqual(at(7).getTime());
  expect(m.getTime()).toBeLessThan(at(12).getTime());
  expect(due({ now: new Date(m.getTime() - 1000) })).toBe(false);
  expect(due({ now: m })).toBe(true);
  expect(due({ now: at(13.9) })).toBe(true); // still not seen this week
});

test("different users get different moments", () => {
  const moments = ["a", "b", "c", "d", "e"].map((s) => moment(s, 1).getTime());
  expect(new Set(moments).size).toBeGreaterThan(1);
});

test("at most once a week, and never twice within 4 days", () => {
  expect(due({ now: at(13.9), lastShownAt: at(8) })).toBe(false); // already this week
  // Shown late in week 1, then week 2's moment comes early: waits until 4 days have passed.
  const m2 = moment("user-1", 2);
  const late = new Date(m2.getTime() - 2 * DAY);
  expect(due({ now: m2, lastShownAt: late })).toBe(false);
  // m2 is before day 19, so 4 days after `late` is still in week 2.
  expect(due({ now: new Date(late.getTime() + 4 * DAY + 1000), lastShownAt: late })).toBe(true);
  expect(due({ now: at(20.9), lastShownAt: at(10) })).toBe(true);
});

test("off when turned off, while a checkpoint is due, and for a week after a checkpoint", () => {
  expect(due({ now: at(13), enabled: false })).toBe(false);
  expect(due({ now: at(13), checkpointDue: true })).toBe(false);
  expect(due({ now: at(34), lastCheckpointAt: at(30) })).toBe(false);
  expect(due({ now: at(34) })).toBe(true);
});

const tr = (p: Partial<TestResult>): TestResult => ({
  kind: "baseline", checkpointNumber: null, drillId: "chain", rawScore: 5, details: {}, takenAt: "2026-01-01T10:00:00Z", ...p,
});

test("baseline finished at its last test, or null while unfinished", () => {
  const results = DRILL_ORDER.map((d, i) => tr({ drillId: d, takenAt: `2026-01-0${i + 1}T10:00:00Z` }));
  expect(baselineFinishedAt(results)).toEqual(new Date("2026-01-05T10:00:00Z"));
  expect(baselineFinishedAt(results.slice(1))).toBeNull();
});
