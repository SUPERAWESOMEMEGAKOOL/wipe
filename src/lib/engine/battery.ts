import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import type { TestResult } from "@/lib/db/types";
import { checkpointDue } from "./checkpoint";

export interface BatteryStatus {
  baselineDone: DrillId[];
  baselineComplete: boolean;
  /** When the last complete battery (baseline or checkpoint) finished. */
  lastBatteryAt: string | null;
  checkpointNumbers: number[];
  /** A checkpoint that was started but not finished. */
  activeCheckpoint: { number: number; done: DrillId[] } | null;
  /** True when a checkpoint can be taken now (28 days passed, or one is in progress). */
  checkpointDue: boolean;
}

const latest = (rows: TestResult[]) => rows.reduce((a, r) => (r.takenAt > a ? r.takenAt : a), rows[0]?.takenAt ?? "");

export function batteryStatus(results: TestResult[], now: Date): BatteryStatus {
  const baseline = results.filter((r) => r.kind === "baseline");
  const baselineDone = DRILL_ORDER.filter((d) => baseline.some((r) => r.drillId === d));
  const baselineComplete = baselineDone.length === DRILL_ORDER.length;

  const checkpoints = results.filter((r) => r.kind === "checkpoint");
  const checkpointNumbers = [...new Set(checkpoints.map((r) => r.checkpointNumber as number))].sort((a, b) => a - b);
  let lastBatteryAt = baselineComplete ? latest(baseline) : null;
  let activeCheckpoint: BatteryStatus["activeCheckpoint"] = null;
  for (const n of checkpointNumbers) {
    const rows = checkpoints.filter((r) => r.checkpointNumber === n);
    const done = DRILL_ORDER.filter((d) => rows.some((r) => r.drillId === d));
    // A checkpoint repeats the drills that had a baseline when it started. A drill added later
    // (Typing, 2026-12-13) does not turn checkpoints finished before it into unfinished ones.
    const started = rows.reduce((a, r) => (r.takenAt < a ? r.takenAt : a), rows[0].takenAt);
    const required = DRILL_ORDER.filter((d) => baseline.some((r) => r.drillId === d && r.takenAt <= started));
    if (required.every((d) => done.includes(d))) {
      const at = latest(rows);
      if (lastBatteryAt === null || at > lastBatteryAt) lastBatteryAt = at;
    } else activeCheckpoint = { number: n, done };
  }

  const due = baselineComplete && (activeCheckpoint !== null || (lastBatteryAt !== null && checkpointDue(new Date(lastBatteryAt), now)));
  return { baselineDone, baselineComplete, lastBatteryAt, checkpointNumbers, activeCheckpoint, checkpointDue: due };
}

export function dayOneScores(results: TestResult[]): Record<DrillId, number | null> {
  return Object.fromEntries(
    DRILL_ORDER.map((d) => [d, results.find((r) => r.kind === "baseline" && r.drillId === d)?.rawScore ?? null]),
  ) as Record<DrillId, number | null>;
}

/**
 * Scores at standard settings (standard-test runs + checkpoints), oldest first. Used for the planner and Stats.
 * Pass every standard run (History.standard), not just recent runs, or older ones are missed.
 */
export function standardScores(drillId: DrillId, results: TestResult[], runs: DrillResult[]): number[] {
  const fromCheckpoints = results
    .filter((r) => r.kind === "checkpoint" && r.drillId === drillId)
    .map((r) => ({ at: r.takenAt, score: r.rawScore }));
  const fromRuns = runs
    .filter((r) => r.drillId === drillId && r.atStandardSettings)
    .map((r) => ({ at: r.startedAt, score: r.score }));
  return [...fromCheckpoints, ...fromRuns]
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
    .map((x) => x.score);
}

/** When the drill was last done at standard settings (baseline, checkpoint or standard run). */
export function lastStandardAt(drillId: DrillId, results: TestResult[], runs: DrillResult[]): Date | null {
  const times = [
    ...results.filter((r) => r.drillId === drillId).map((r) => r.takenAt),
    ...runs.filter((r) => r.drillId === drillId && r.atStandardSettings).map((r) => r.startedAt),
  ].map((t) => new Date(t).getTime());
  return times.length ? new Date(Math.max(...times)) : null;
}
