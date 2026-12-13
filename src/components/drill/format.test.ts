import { expect, test } from "vitest";
import { formatChange } from "./format";

test("percentage changes", () => {
  expect(formatChange({ kind: "percent", value: 0.124 })).toBe("+12%");
  expect(formatChange({ kind: "percent", value: -0.05 })).toBe("−5%");
  expect(formatChange({ kind: "percent", value: 0 })).toBe("+0%");
});

test("plain differences (Day One was 0)", () => {
  expect(formatChange({ kind: "points", value: 5 })).toBe("+5");
  expect(formatChange({ kind: "points", value: 4.5 })).toBe("+4.5");
  expect(formatChange({ kind: "points", value: -2 })).toBe("−2");
  expect(formatChange({ kind: "points", value: 0 })).toBe("+0");
});
