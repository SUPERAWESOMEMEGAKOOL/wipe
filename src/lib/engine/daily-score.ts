import type { DrillId } from "@/lib/drills/types";

/**
 * Raw result → points out of 1,000, as anchor points joined by straight lines (raw ascending).
 * An average adult scores about 500; the curve flattens toward the top. Estimates from published and
 * community norms (see docs/superpowers/specs/2026-12-14-daily-score-design.md), to be tuned with real data.
 */
export const POINTS_ANCHORS: Record<DrillId, [raw: number, points: number][]> = {
  // Median reaction time in ms: lower is better. Human Benchmark's average is about 273 ms.
  snap: [[140, 1000], [160, 950], [190, 850], [225, 700], [275, 500], [350, 330], [450, 150], [600, 0]],
  // Longest sequence repeated.
  chain: [[0, 0], [4, 200], [7, 400], [9, 500], [12, 700], [15, 850], [20, 1000]],
  // MaRs-IB puzzles right out of 12.
  pattern: [[0, 0], [4, 250], [7, 500], [9, 700], [11, 900], [12, 1000]],
  // Different words in 60 s.
  "word-burst": [[0, 0], [6, 250], [12, 500], [18, 700], [25, 900], [30, 1000]],
  // Correct answers in 120 s at Zetamac defaults.
  sprint: [[0, 0], [10, 150], [25, 350], [40, 500], [55, 700], [70, 850], [90, 1000]],
  // Words per minute (Dhakal et al. 2018: average 52).
  typing: [[0, 0], [20, 150], [40, 400], [52, 500], [70, 700], [90, 850], [120, 1000]],
};

/** How many skills make up the day's score. */
export const DAY_COUNT = 3;

export function pointsFor(drillId: DrillId, raw: number): number {
  const a = POINTS_ANCHORS[drillId];
  if (raw <= a[0][0]) return a[0][1];
  for (let i = 1; i < a.length; i++) {
    const [x1, y1] = a[i];
    if (raw <= x1) {
      const [x0, y0] = a[i - 1];
      return Math.round(y0 + ((raw - x0) / (x1 - x0)) * (y1 - y0));
    }
  }
  return a[a.length - 1][1];
}

export type SkillPoints = { drillId: DrillId; points: number };

/** The day's score: the first run of each skill counts, and the best DAY_COUNT of those add up (out of 3,000). */
export function dayScore(runs: { drillId: DrillId; score: number }[]): { total: number; counted: SkillPoints[]; all: SkillPoints[] } {
  const all: SkillPoints[] = [];
  for (const r of runs) {
    if (!all.some((p) => p.drillId === r.drillId)) all.push({ drillId: r.drillId, points: pointsFor(r.drillId, r.score) });
  }
  const counted = [...all].sort((x, y) => y.points - x.points).slice(0, DAY_COUNT);
  return { total: counted.reduce((t, p) => t + p.points, 0), counted, all };
}
