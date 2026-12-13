import type { DrillId } from "@/lib/drills/types";
import type { DayOneChange } from "@/lib/engine/progress";

export function formatScore(drillId: DrillId, score: number): string {
  switch (drillId) {
    case "snap": return `${Math.round(score)} ms`;
    case "chain": return `${score} in a row`;
    case "pattern": return `${score}`;
    case "word-burst": return `${score} words`;
    case "sprint": return `${score} correct`;
    case "typing": return `${Math.round(score)} wpm`;
  }
}

/** +12% / −5%, or a plain difference such as +5 when Day One was 0 (positive means better). */
export function formatChange(change: DayOneChange): string {
  const n = change.kind === "percent" ? Math.round(change.value * 100) : Math.round(change.value * 10) / 10;
  return `${n >= 0 ? "+" : "−"}${Math.abs(n)}${change.kind === "percent" ? "%" : ""}`;
}
