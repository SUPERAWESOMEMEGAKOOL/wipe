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

describe("homeDayLabel", () => {
  it("counts up to three skills, then shows the score", async () => {
    const { homeDayLabel } = await import("./day");
    expect(homeDayLabel(EMPTY_DAY)).toBe("Today · 0 of 3");
    expect(homeDayLabel(day([{ drillId: "snap", score: 275 }, { drillId: "sprint", score: 40 }]))).toBe("Today · 2 of 3");
    const three = day([{ drillId: "snap", score: 275 }, { drillId: "sprint", score: 70 }, { drillId: "typing", score: 90 }]);
    expect(homeDayLabel(three)).toBe("Today · 2,200 / 3,000");
    expect(homeDayLabel({ ...three, locked: true })).toBe("Today · 2,200 / 3,000 · final");
  });
  it("is final after all six skills", async () => {
    const { homeDayLabel } = await import("./day");
    const six = day([
      { drillId: "snap", score: 275 }, { drillId: "sprint", score: 40 }, { drillId: "typing", score: 52 },
      { drillId: "chain", score: 9 }, { drillId: "pattern", score: 7 }, { drillId: "word-burst", score: 12 },
    ]);
    expect(homeDayLabel(six)).toBe("Today · 1,500 / 3,000 · final");
  });
});
