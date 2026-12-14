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

describe("revealAfter", () => {
  it("shows nothing before the third skill", async () => {
    const { revealAfter } = await import("./day");
    expect(revealAfter(day([{ drillId: "snap", score: 275 }]), "sprint", 40)).toBeNull();
  });
  it("shows the score from the third skill, with the previous total after that", async () => {
    const { revealAfter } = await import("./day");
    const two = day([{ drillId: "snap", score: 275 }, { drillId: "sprint", score: 40 }]);
    expect(revealAfter(two, "typing", 52)).toMatchObject({ previousTotal: null, final: false, score: { total: 1500 } });
    const three = day([...two.runs, { drillId: "typing", score: 52 }]);
    expect(revealAfter(three, "chain", 20)).toMatchObject({ previousTotal: 1500, final: false, score: { total: 2000 } });
  });
  it("counts different skills, not runs, and is final at six", async () => {
    const { revealAfter } = await import("./day");
    const doubled = day([{ drillId: "snap", score: 275 }, { drillId: "snap", score: 200 }]);
    expect(revealAfter(doubled, "sprint", 40)).toBeNull();
    const five = day([
      { drillId: "snap", score: 275 }, { drillId: "sprint", score: 40 }, { drillId: "typing", score: 52 },
      { drillId: "chain", score: 9 }, { drillId: "pattern", score: 7 },
    ]);
    expect(revealAfter(five, "word-burst", 12)?.final).toBe(true);
  });
});
