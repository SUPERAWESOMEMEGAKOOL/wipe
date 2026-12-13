import { expect, test } from "vitest";
import { parsePlannedDrills, resumePoint } from "./resume";
import type { PlannedDrill } from "./planner";

const t = (drillId: PlannedDrill["drillId"]): PlannedDrill => ({ drillId, mode: "training" });
const s = (drillId: PlannedDrill["drillId"]): PlannedDrill => ({ drillId, mode: "standard" });

test("reads stored plans: the current format and the older list of drill names", () => {
  expect(parsePlannedDrills([{ drillId: "chain", mode: "standard" }, { drillId: "snap", mode: "training" }])).toEqual([s("chain"), t("snap")]);
  expect(parsePlannedDrills(["chain", "sprint"])).toEqual([t("chain"), t("sprint")]);
});

test("ignores entries it does not understand instead of failing", () => {
  expect(parsePlannedDrills([{ drillId: "nope", mode: "training" }, "chain", 7, null, { drillId: "snap", mode: "weird" }])).toEqual([t("chain")]);
  expect(parsePlannedDrills(null)).toEqual([]);
  expect(parsePlannedDrills({})).toEqual([]);
});

const plan = [s("chain"), t("pattern"), t("sprint"), t("sprint"), t("snap")];

test("resumes after the last saved round", () => {
  expect(resumePoint(plan, [])).toBe(0);
  expect(resumePoint(plan, [{ drillId: "chain", mode: "standard" }, { drillId: "pattern", mode: "training" }])).toBe(2);
  expect(resumePoint(plan, [{ drillId: "chain", mode: "standard" }, { drillId: "pattern", mode: "training" },
    { drillId: "sprint", mode: "training" }, { drillId: "sprint", mode: "training" }, { drillId: "snap", mode: "training" }])).toBe(5);
});

test("a skipped round (not saved) is stepped over when a later round was saved", () => {
  // Pattern was skipped after a save error; Sprint was then saved.
  expect(resumePoint(plan, [{ drillId: "chain", mode: "standard" }, { drillId: "sprint", mode: "training" }])).toBe(3);
});

test("a standard round only matches a standard run", () => {
  expect(resumePoint([s("chain"), t("chain")], [{ drillId: "chain", mode: "training" }])).toBe(2);
});

test("runs that do not fit the plan are ignored", () => {
  expect(resumePoint(plan, [{ drillId: "word-burst", mode: "training" }])).toBe(0);
});
