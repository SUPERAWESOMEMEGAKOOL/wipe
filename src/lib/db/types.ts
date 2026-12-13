import type { DrillId, DrillMode, TrialRecord } from "@/lib/drills/types";

export interface DrillRunRow {
  session_id: string | null;
  drill_id: DrillId;
  mode: DrillMode;
  level_start: number;
  level_end: number;
  score: number | string;
  accuracy: number | string | null;
  median_rt_ms: number | string | null;
  at_standard_settings: boolean;
  ended_early: boolean;
  trials: TrialRecord[];
  started_at: string;
  duration_ms: number;
}

export interface SkillStateRow {
  drill_id: DrillId;
  current_level: number;
  personal_best: Record<string, number>;
  last_played_at: string | null;
}

export interface TestResultRow {
  kind: "baseline" | "checkpoint";
  checkpoint_number: number | null;
  drill_id: DrillId;
  raw_score: number | string;
  details: unknown;
  taken_at: string;
}

export interface TestResult {
  kind: "baseline" | "checkpoint";
  checkpointNumber: number | null;
  drillId: DrillId;
  rawScore: number;
  details: unknown;
  takenAt: string;
}

export type SaveOutcome = "saved" | "already-saved";
export type SessionLength = "short" | "normal";
export interface Settings {
  sessionLength: SessionLength;
  /** Show the weekly "You vs Day One" look back on the home screen. */
  weeklyRecap: boolean;
  /** When the weekly look back was last shown (ISO), or null. */
  recapShownAt: string | null;
  /** Tests whose practice try has been done: their practice option is no longer offered. */
  practiced: DrillId[];
}
export interface Profile {
  id: string;
  createdAt: string;
  settings: Settings;
}
