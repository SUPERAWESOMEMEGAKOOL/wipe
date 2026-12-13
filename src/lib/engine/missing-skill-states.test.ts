import { expect, test } from "vitest";
import { missingSkillStates } from "./missing-skill-states";

const none = { chain: null, pattern: null, "word-burst": null, snap: null, sprint: null, typing: null };

test("creates a start level from Day One for each drill without a state", () => {
  const out = missingSkillStates({ ...none, sprint: { drillId: "sprint", currentLevel: 4, personalBest: {}, lastPlayedAt: null } },
    { chain: 7, pattern: 12, "word-burst": 25, snap: 260, sprint: 30, typing: 52 });
  expect(out.map((s) => [s.drillId, s.currentLevel])).toEqual([["chain", 5], ["pattern", 6], ["word-burst", 3], ["snap", 1], ["typing", 3]]);
});

test("nothing to create when every drill has a state or no Day One", () => {
  expect(missingSkillStates(none, { ...none })).toEqual([]);
});
