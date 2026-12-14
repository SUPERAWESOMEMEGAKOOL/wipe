export type Skill = "memory" | "thinking" | "language" | "reaction" | "arithmetic" | "typing";
export type DrillId = "chain" | "pattern" | "word-burst" | "snap" | "sprint" | "typing";
/** "training" is only found on runs saved before training levels were removed (2026-12-14). */
export type DrillMode = "practice" | "baseline" | "training" | "standard";

export interface LevelTable<P = Record<string, unknown>> {
  /** Level used for "standard settings" runs (these count toward progress). */
  standardLevel: number;
  /** Baseline score → starting training level. Highest entry with atLeast ≤ score wins. */
  startFromBaseline: { atLeast: number; level: number }[];
  /** Contiguous levels 1..N. */
  levels: (P & { level: number })[];
}

export interface DrillDef<P = Record<string, unknown>> {
  id: DrillId;
  skill: Skill;
  name: string;
  higherIsBetter: boolean;
  estimatedSeconds: number;
  table: LevelTable<P>;
}

export interface TrialRecord {
  index: number;
  level: number;
  correct: boolean | null;
  rtMs: number | null;
  data: Record<string, unknown>;
  /** ms since drill start */
  at: number;
}

export interface DrillResult {
  drillId: DrillId;
  mode: DrillMode;
  levelStart: number;
  levelEnd: number;
  score: number;
  accuracy: number | null;
  medianRtMs: number | null;
  atStandardSettings: boolean;
  endedEarly: boolean;
  trials: TrialRecord[];
  startedAt: string;
  durationMs: number;
}

export interface DrillProps {
  mode: DrillMode;
  level: number;
  onFinish: (result: DrillResult) => void;
}
