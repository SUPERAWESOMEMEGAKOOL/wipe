import { DRILL_ORDER } from "@/lib/drills/registry";
import type { TestResult } from "@/lib/db/types";

/**
 * The weekly look back at Day One: the only time, besides a checkpoint, that Day One is shown.
 * It appears at most once a week, at a random moment, and never twice within a few days, so it
 * stays a small surprise instead of something to dread or tune out.
 */
export const RECAP = {
  weekMs: 7 * 86_400_000,
  /** It appears at a random moment in the first 5 days of each week since the baseline. */
  windowMs: 5 * 86_400_000,
  /** Never two within 4 days (e.g. late in one week, then early in the next). */
  minGapMs: 4 * 86_400_000,
} as const;

/** A number in [0, 1) from a string, always the same for the same string (FNV-1a). */
export function seededFraction(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 2 ** 32;
}

/** When the baseline was finished (its last test), or null if it is not finished. */
export function baselineFinishedAt(results: TestResult[]): Date | null {
  const base = results.filter((r) => r.kind === "baseline");
  if (DRILL_ORDER.some((d) => !base.some((r) => r.drillId === d))) return null;
  return new Date(Math.max(...base.map((r) => new Date(r.takenAt).getTime())));
}

/**
 * Whether to show the weekly look back now. Each week since the baseline has its own random moment
 * (from the seed, so it does not change between visits); it shows the first time the home screen is
 * opened after that moment, if it has not been shown that week.
 */
export function recapDue(input: {
  baselineAt: Date;
  now: Date;
  lastShownAt: Date | null;
  /** Per user (e.g. the profile id), so users do not all see it at the same moment. */
  seed: string;
  enabled: boolean;
  /** A checkpoint report covers the same ground: skip while one is due, and for a week after one. */
  checkpointDue: boolean;
  lastCheckpointAt: Date | null;
}): boolean {
  const { baselineAt, now, lastShownAt, seed, enabled, checkpointDue, lastCheckpointAt } = input;
  if (!enabled || checkpointDue) return false;
  const t = now.getTime();
  const week = Math.floor((t - baselineAt.getTime()) / RECAP.weekMs);
  if (week < 1) return false;
  const weekStart = baselineAt.getTime() + week * RECAP.weekMs;
  if (t < weekStart + seededFraction(`${seed}:${week}`) * RECAP.windowMs) return false;
  if (lastShownAt && lastShownAt.getTime() >= weekStart) return false;
  if (lastShownAt && t - lastShownAt.getTime() < RECAP.minGapMs) return false;
  if (lastCheckpointAt && t - lastCheckpointAt.getTime() < RECAP.weekMs) return false;
  return true;
}
