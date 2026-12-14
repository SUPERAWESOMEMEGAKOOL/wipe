import { expect, test } from "vitest";
import { DRILL_ORDER } from "@/lib/drills/registry";
import { msUntilTomorrow, startOfToday, todayFill } from "./today-fill";

const now = new Date(2026, 11, 13, 15, 0); // 3 pm local time
const today = (h: number) => new Date(2026, 11, 13, h).toISOString();
const yesterday = new Date(2026, 11, 12, 23, 59).toISOString();

test("today starts at local midnight", () => {
  expect(startOfToday(now)).toEqual(new Date(2026, 11, 13));
});

test("each drill done today fills an equal share, counted once", () => {
  const r = todayFill([
    { drillId: "typing", at: today(9) }, { drillId: "typing", at: today(10) }, { drillId: "snap", at: today(1) },
  ], now);
  expect(r.done).toEqual(["snap", "typing"]);
  expect(r.fraction).toBeCloseTo(2 / DRILL_ORDER.length);
});

test("yesterday's drills do not count, and every drill done today fills it completely", () => {
  expect(todayFill([{ drillId: "chain", at: yesterday }], now)).toEqual({ done: [], fraction: 0 });
  expect(todayFill(DRILL_ORDER.map((d) => ({ drillId: d, at: today(8) })), now).fraction).toBe(1);
});

test("unknown drill ids are ignored", () => {
  expect(todayFill([{ drillId: "juggling", at: today(8) }], now).done).toEqual([]);
});

test("msUntilTomorrow counts to the next local midnight", () => {
  expect(msUntilTomorrow(new Date(2026, 11, 14, 23, 59, 0))).toBe(60_000);
  expect(msUntilTomorrow(new Date(2026, 11, 14, 0, 0, 0))).toBe(24 * 3600_000);
});

test("yesterday's rounds don't count once the day has changed", () => {
  const played = [{ drillId: DRILL_ORDER[0], at: new Date(2026, 11, 13, 21, 0).toISOString() }];
  expect(todayFill(played, new Date(2026, 11, 13, 23, 0)).done).toEqual([DRILL_ORDER[0]]);
  expect(todayFill(played, new Date(2026, 11, 14, 0, 5)).done).toEqual([]);
});

test("dayKey is the local date as yyyymmdd", async () => {
  const { dayKey } = await import("./today-fill");
  expect(dayKey(new Date(2026, 11, 14, 23, 0))).toBe(20261214);
  expect(dayKey(new Date(2027, 0, 2, 0, 5))).toBe(20270102);
});
