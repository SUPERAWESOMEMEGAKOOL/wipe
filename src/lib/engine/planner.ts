import { DRILLS, DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";

export interface PlannerInput {
  now: Date;
  length: "short" | "normal";
  lastPlayed: Record<DrillId, Date | null>;
  /** Progress vs Day One per drill (null = unknown). */
  gains: Record<DrillId, number | null>;
}

export const SESSION_BUDGET_SECONDS = { short: 360, normal: 720 } as const;
const DAY_MS = 24 * 60 * 60 * 1000;
const DUE_AFTER_MS = DAY_MS;
const EXTRA_CAP = 0.4;

const est = (d: DrillId) => DRILLS[d].estimatedSeconds;

/**
 * Builds today's session:
 * 1. Drills not played in the last 24 h come first (never-played first, then oldest),
 *    so every skill comes up at least every 2 days.
 * 2. Other drills fill the remaining time.
 * 3. Extra rounds go to the drill with the smallest gain vs Day One, capped at 40% of the session.
 */
export function planSession(input: PlannerInput): DrillId[] {
  const budget = SESSION_BUDGET_SECONDS[input.length];
  const age = (d: DrillId) => {
    const t = input.lastPlayed[d];
    return t === null ? Infinity : input.now.getTime() - t.getTime();
  };
  const byOldest = (a: DrillId, b: DrillId) => age(b) - age(a) || DRILL_ORDER.indexOf(a) - DRILL_ORDER.indexOf(b);
  const due = DRILL_ORDER.filter((d) => age(d) >= DUE_AFTER_MS).sort(byOldest);
  const rest = DRILL_ORDER.filter((d) => age(d) < DUE_AFTER_MS).sort(byOldest);

  const chosen: DrillId[] = [];
  let total = 0;
  for (const d of [...due, ...rest]) {
    if (total + est(d) <= budget || (due.includes(d) && chosen.length === 0)) {
      chosen.push(d);
      total += est(d);
    }
  }
  const firstPass = DRILL_ORDER.filter((d) => chosen.includes(d));

  const withGain = firstPass.filter((d) => input.gains[d] !== null);
  if (withGain.length === 0) return firstPass;
  const weakest = withGain.reduce((a, b) => ((input.gains[b] as number) < (input.gains[a] as number) ? b : a));

  const extras: DrillId[] = [];
  let weakestTime = est(weakest);
  while (total + est(weakest) <= budget && weakestTime + est(weakest) <= EXTRA_CAP * budget) {
    extras.push(weakest);
    total += est(weakest);
    weakestTime += est(weakest);
  }
  return [...firstPass, ...extras];
}

export interface PlannedDrill {
  drillId: DrillId;
  mode: "training" | "standard";
}

/** A drill gets a standard test in a session once its last standard-settings score is this old. */
export const STANDARD_EVERY_DAYS = 7;

/**
 * Turns one round of today's plan into a standard test, so "vs Day One" (and the weakest-skill
 * extras that depend on it) gets fresh data. At most one per session, so a session never becomes
 * a full re-test: the planned drill whose last standard score is oldest, on its first round.
 */
export function withStandardTest(plan: DrillId[], lastStandard: Record<DrillId, Date | null>, now: Date): PlannedDrill[] {
  const age = (d: DrillId) => {
    const t = lastStandard[d];
    return t === null ? Infinity : now.getTime() - t.getTime();
  };
  const due = [...new Set(plan)].filter((d) => age(d) >= STANDARD_EVERY_DAYS * DAY_MS);
  const pick = due.length ? due.reduce((a, b) => (age(b) > age(a) ? b : a)) : null;
  const at = pick === null ? -1 : plan.indexOf(pick);
  return plan.map((drillId, i) => ({ drillId, mode: i === at ? "standard" : "training" }));
}
