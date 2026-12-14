import { describe, expect, it } from "vitest";
import { countsToday, EMPTY_DAY, isDailySession, type DayState } from "./day";

const day = (runs: DayState["runs"], locked = false): DayState => ({ sessionId: "s1", locked, runs });

describe("countsToday", () => {
  it("the first test of a skill counts", () => {
    expect(countsToday(EMPTY_DAY, "snap")).toBe(true);
    expect(countsToday(day([{ drillId: "sprint", score: 40 }]), "snap")).toBe(true);
  });
  it("a replay of a skill already played today does not count", () => {
    expect(countsToday(day([{ drillId: "snap", score: 280 }]), "snap")).toBe(false);
  });
  it("nothing counts once the day's score is locked", () => {
    expect(countsToday(day([], true), "snap")).toBe(false);
  });
});

describe("isDailySession", () => {
  it("knows the day's session from old planned sessions", () => {
    expect(isDailySession({ kind: "daily" })).toBe(true);
    expect(isDailySession([{ drillId: "snap", mode: "training" }])).toBe(false);
    expect(isDailySession(null)).toBe(false);
    expect(isDailySession("daily")).toBe(false);
  });
});
