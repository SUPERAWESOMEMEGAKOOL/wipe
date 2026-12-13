import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId, DrillMode } from "@/lib/drills/types";
import type { PlannedDrill } from "./planner";

const isDrillId = (v: unknown): v is DrillId => typeof v === "string" && (DRILL_ORDER as string[]).includes(v);

/**
 * Reads a session's stored plan (sessions.planned_drills). Sessions made before the weekly standard
 * test stored a plain list of drill ids; those are training rounds. Unknown entries are dropped.
 */
export function parsePlannedDrills(stored: unknown): PlannedDrill[] {
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((x): PlannedDrill[] => {
    if (isDrillId(x)) return [{ drillId: x, mode: "training" }];
    if (x && typeof x === "object" && isDrillId((x as PlannedDrill).drillId)) {
      const mode = (x as PlannedDrill).mode;
      if (mode === "training" || mode === "standard") return [{ drillId: (x as PlannedDrill).drillId, mode }];
    }
    return [];
  });
}

/**
 * Where to pick a session up again: the round after the last saved one. Saved runs (oldest first)
 * are matched to the plan in order, so a round skipped after a save error is stepped over.
 */
export function resumePoint(plan: PlannedDrill[], savedRuns: { drillId: DrillId; mode: DrillMode }[]): number {
  let next = 0;
  for (const run of savedRuns) {
    const at = plan.findIndex((p, i) => i >= next && p.drillId === run.drillId && p.mode === run.mode);
    if (at !== -1) next = at + 1;
  }
  return next;
}
