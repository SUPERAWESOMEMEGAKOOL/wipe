import { expect, test } from "vitest";
import { createRng, randInt } from "@/lib/random";
import { nextLevelAfterRun } from "./between-runs";
import { levelScoresFor, summarizeLevelHistory } from "./level-history";
import { resultsSummary } from "./progress";

test("summary of earlier runs at a level", () => {
  expect(summarizeLevelHistory([], true)).toEqual({ count: 0, last: null, bestBeforeLast: null });
  expect(summarizeLevelHistory([7], true)).toEqual({ count: 1, last: 7, bestBeforeLast: null });
  expect(summarizeLevelHistory([10, 30, 12, 20], true)).toEqual({ count: 4, last: 20, bestBeforeLast: 30 });
  expect(summarizeLevelHistory([300, 250, 280], false)).toEqual({ count: 3, last: 280, bestBeforeLast: 250 });
});

test("the short score list gives the same PB and level-up result as the full history", () => {
  const rng = createRng(7);
  for (let i = 0; i < 3000; i++) {
    const higherIsBetter = rng() < 0.5;
    const full = Array.from({ length: randInt(rng, 0, 80) }, () => randInt(rng, 1, 40));
    const score = randInt(rng, 1, 40);
    const short = levelScoresFor(summarizeLevelHistory(full, higherIsBetter));
    expect(short.length).toBeLessThanOrEqual(2);

    const rule = (prior: number[]) =>
      nextLevelAfterRun({ level: 2, maxLevel: 5, accuracy: 0.9, scoresAtLevel: [...prior, score], higherIsBetter });
    expect(rule(short)).toEqual(rule(full));

    const summary = (prior: number[]) =>
      resultsSummary({ score, previousScoresAtLevel: prior, dayOne: null, higherIsBetter, comparableToDayOne: false });
    expect(summary(short)).toEqual(summary(full));
  }
});
