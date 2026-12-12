import { expect, test } from "vitest";
import { checkpointDue, nextCheckpointNumber } from "./checkpoint";

test("checkpoint due at 28 days", () => {
  const t0 = new Date("2026-01-01T00:00:00Z");
  expect(checkpointDue(t0, new Date("2026-01-28T00:00:00Z"))).toBe(false);
  expect(checkpointDue(t0, new Date("2026-01-29T00:00:00Z"))).toBe(true);
});

test("next checkpoint number", () => {
  expect(nextCheckpointNumber([])).toBe(1);
  expect(nextCheckpointNumber([1, 2])).toBe(3);
});
