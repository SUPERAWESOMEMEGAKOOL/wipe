import type { DrillResult } from "@/lib/drills/types";
import { isDrillId } from "@/lib/drills/registry";
import type { SkillState } from "@/lib/engine/skill-state";
import type { DrillRunRow, SkillStateRow, TestResult, TestResultRow } from "./types";

/** Postgres `numeric` columns come back as strings. */
const num = (v: number | string) => Number(v);
const numOrNull = (v: number | string | null) => (v === null ? null : Number(v));

export function drillResultToRow(r: DrillResult, sessionId: string | null): DrillRunRow {
  return {
    session_id: sessionId,
    drill_id: r.drillId,
    mode: r.mode,
    level_start: r.levelStart,
    level_end: r.levelEnd,
    score: r.score,
    accuracy: r.accuracy,
    median_rt_ms: r.medianRtMs,
    at_standard_settings: r.atStandardSettings,
    ended_early: r.endedEarly,
    trials: r.trials,
    started_at: r.startedAt,
    duration_ms: Math.round(r.durationMs),
  };
}

export function rowToDrillResult(row: DrillRunRow): DrillResult {
  return {
    drillId: row.drill_id,
    mode: row.mode,
    levelStart: row.level_start,
    levelEnd: row.level_end,
    score: num(row.score),
    accuracy: numOrNull(row.accuracy),
    medianRtMs: numOrNull(row.median_rt_ms),
    atStandardSettings: row.at_standard_settings,
    endedEarly: row.ended_early,
    trials: row.trials,
    startedAt: new Date(row.started_at).toISOString(),
    durationMs: row.duration_ms,
  };
}

export function skillStateToRow(s: SkillState): SkillStateRow {
  return { drill_id: s.drillId, current_level: s.currentLevel, personal_best: s.personalBest, last_played_at: s.lastPlayedAt };
}

export function rowToSkillState(row: SkillStateRow): SkillState {
  return {
    drillId: row.drill_id,
    currentLevel: row.current_level,
    personalBest: row.personal_best ?? {},
    lastPlayedAt: row.last_played_at === null ? null : new Date(row.last_played_at).toISOString(),
  };
}

/** Maps loaded rows, leaving out drills Wipe no longer has (their rows stay saved). */
export function rowsToTestResults(rows: (Omit<TestResultRow, "drill_id"> & { drill_id: string })[]): TestResult[] {
  return rows.flatMap((r) => (isDrillId(r.drill_id) ? [rowToTestResult({ ...r, drill_id: r.drill_id })] : []));
}

export function rowToTestResult(row: TestResultRow): TestResult {
  return {
    kind: row.kind,
    checkpointNumber: row.checkpoint_number,
    drillId: row.drill_id,
    rawScore: num(row.raw_score),
    details: row.details,
    takenAt: row.taken_at,
  };
}

/** Postgres error 23505: the row already exists (e.g. a baseline saved twice). */
export function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}
