import { expect, test } from "vitest";
import {
  BASELINE_ITEMS, MARSIB_ITEMS, MARSIB_LEVELS, PRACTICE_ITEM, baselineSet, imageUrl, itemImageUrls, levelOf,
  optionOrder, trainingPool,
} from "./pattern";
import { createRng } from "@/lib/random";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

test("all 80 MaRs-IB items are present, each with a level 1–6", () => {
  expect(MARSIB_ITEMS).toHaveLength(80);
  for (const it of MARSIB_ITEMS) {
    expect(levelOf(it.item)).toBeGreaterThanOrEqual(1);
    expect(levelOf(it.item)).toBeLessThanOrEqual(MARSIB_LEVELS);
  }
  expect(MARSIB_LEVELS).toBe(6);
});

test("level follows the published dimensionality score, with 6–8 grouped as level 6", () => {
  const byDim = (d: number) => MARSIB_ITEMS.find((it) => it.dimensionality === d)!.item;
  expect(levelOf(byDim(1))).toBe(1);
  expect(levelOf(byDim(5))).toBe(5);
  expect(levelOf(byDim(8))).toBe(6);
});

test("baseline: 12 items, 2 per level, from easy to hard", () => {
  expect(BASELINE_ITEMS).toHaveLength(12);
  expect(BASELINE_ITEMS.map(levelOf)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
});

test("training never uses a baseline or practice item", () => {
  for (let level = 1; level <= MARSIB_LEVELS; level++) {
    const pool = trainingPool(level);
    expect(pool.length).toBeGreaterThan(0);
    for (const item of pool) {
      expect(BASELINE_ITEMS).not.toContain(item);
      expect(item).not.toBe(PRACTICE_ITEM);
      expect(levelOf(item)).toBe(level);
    }
  }
  expect(BASELINE_ITEMS).not.toContain(PRACTICE_ITEM);
  expect(levelOf(PRACTICE_ITEM)).toBe(1);
});

test("option order is a shuffle of the 4 options", () => {
  const order = optionOrder(createRng(1));
  expect([...order].sort()).toEqual([1, 2, 3, 4]);
});

test("baseline set is the same every time", () => {
  expect(baselineSet()).toEqual(baselineSet());
  expect(baselineSet().map((b) => b.item)).toEqual(BASELINE_ITEMS);
});

test("image URLs: the matrix is M, options use opaque names that do not reveal the answer", () => {
  expect(imageUrl(10, "M")).toBe("/marsib/10/M.jpeg");
  for (const it of MARSIB_ITEMS) {
    const urls = ([1, 2, 3, 4] as const).map((o) => imageUrl(it.item, o));
    expect(new Set(urls).size).toBe(4);
    for (const u of urls) expect(u).toMatch(new RegExp(`^/marsib/${it.item}/[0-9a-f]{12}\\.jpeg$`));
  }
});

test("every image file exists, and no T1–T4 file is left that would give the answer away", () => {
  const dir = path.join(process.cwd(), "public");
  for (const it of MARSIB_ITEMS) {
    for (const part of ["M", 1, 2, 3, 4] as const) expect(existsSync(path.join(dir, imageUrl(it.item, part)))).toBe(true);
    expect(readdirSync(path.join(dir, "marsib", String(it.item))).filter((f) => /^T\d/.test(f))).toEqual([]);
  }
});

test("an item's images: the matrix and the 4 options", () => {
  expect(itemImageUrls(10)).toEqual(["M", 1, 2, 3, 4].map((p) => imageUrl(10, p as "M" | 1 | 2 | 3 | 4)));
});

test("the daily set: 12 real MaRs-IB items, 2 per level, never test or practice items", async () => {
  const { dailySet } = await import("./pattern");
  const set = dailySet(20261214);
  expect(set).toHaveLength(12);
  expect(set.map((s) => levelOf(s.item))).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  for (const s of set) {
    expect(BASELINE_ITEMS).not.toContain(s.item);
    expect(s.item).not.toBe(PRACTICE_ITEM);
  }
  expect(new Set(set.map((s) => s.item)).size).toBe(12);
});

test("the daily set is the same all day and changes from day to day", async () => {
  const { dailySet } = await import("./pattern");
  expect(dailySet(20261214)).toEqual(dailySet(20261214));
  expect(dailySet(20261214).map((s) => s.item)).not.toEqual(dailySet(20261215).map((s) => s.item));
});
