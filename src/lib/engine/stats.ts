import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import type { DrillId, DrillMode, DrillResult } from "@/lib/drills/types";
import type { TestResult } from "@/lib/db/types";
import { median } from "@/lib/stats";
import { standardScores } from "./battery";
import { changeVsDayOne, type DayOneChange } from "./progress";
import type { SkillState } from "./skill-state";

export interface DrillStats {
  drillId: DrillId;
  /** The baseline test: the first time the drill was ever done. */
  dayOne: { score: number; takenAt: string } | null;
  /** Median of the last 5 standard-settings scores (standard tests and checkpoints). */
  now: number | null;
  /** `now` compared with Day One (positive = better). */
  change: DayOneChange | null;
  /** Best standard-settings score since the baseline. */
  bestStandard: number | null;
  /** Number of standard-settings scores since the baseline. */
  standardCount: number;
  lastCheckpoint: { number: number; score: number } | null;
  /** Current training level and the best training score at that level. */
  level: number | null;
  bestAtLevel: number | null;
  /** Day One, then every standard-settings score, oldest first (for the chart). */
  chart: number[];
}

export interface TodayRound {
  drillId: DrillId;
  mode: DrillMode;
  level: number;
  score: number;
  startedAt: string;
}

export interface Stats {
  drills: DrillStats[];
  /** Rounds played today (since local midnight), oldest first. */
  today: TodayRound[];
  roundsThisWeek: number;
  /** Drills with a standard score since the baseline, and how many of them are above Day One. */
  retested: number;
  improved: number;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export interface StatsInput {
  results: TestResult[];
  /** Recent runs of each drill (for today's rounds). */
  runs: Record<DrillId, DrillResult[]>;
  /** Every standard-settings run of each drill, not just recent ones. */
  standard: Record<DrillId, DrillResult[]>;
  states: Record<DrillId, SkillState | null>;
  /** Counted in the database, so it is right however many rounds were played. */
  roundsThisWeek: number;
}

export function buildStats({ results, runs, standard, states, roundsThisWeek }: StatsInput, now: Date): Stats {
  const drills = DRILL_ORDER.map((d): DrillStats => {
    const higher = DRILLS[d].higherIsBetter;
    const base = results.find((r) => r.kind === "baseline" && r.drillId === d) ?? null;
    const scores = standardScores(d, results, standard[d]);
    const m = median(scores.slice(-5));
    const checkpoints = results.filter((r) => r.kind === "checkpoint" && r.drillId === d);
    const cp = checkpoints.at(-1) ?? null;
    const state = states[d];
    return {
      drillId: d,
      dayOne: base && { score: base.rawScore, takenAt: base.takenAt },
      now: m,
      change: base && m !== null ? changeVsDayOne(base.rawScore, m, higher) : null,
      bestStandard: scores.length === 0 ? null : higher ? Math.max(...scores) : Math.min(...scores),
      standardCount: scores.length,
      lastCheckpoint: cp && { number: cp.checkpointNumber as number, score: cp.rawScore },
      level: state?.currentLevel ?? null,
      bestAtLevel: state?.personalBest[String(state.currentLevel)] ?? null,
      chart: [...(base ? [base.rawScore] : []), ...scores],
    };
  });

  const all = DRILL_ORDER.flatMap((d) => runs[d]);
  const dayStart = startOfDay(now).getTime();
  const today = all
    .filter((r) => new Date(r.startedAt).getTime() >= dayStart)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .map((r) => ({ drillId: r.drillId, mode: r.mode, level: r.levelStart, score: r.score, startedAt: r.startedAt }));
  const retested = drills.filter((s) => s.change !== null);
  return {
    drills,
    today,
    roundsThisWeek,
    retested: retested.length,
    improved: retested.filter((s) => (s.change as DayOneChange).value > 0).length,
  };
}
