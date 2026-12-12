import type { DrillId } from "@/lib/drills/types";

export function formatScore(drillId: DrillId, score: number): string {
  switch (drillId) {
    case "snap": return `${Math.round(score)} ms`;
    case "chain": return `${score} in a row`;
    case "pattern": return `${score}`;
    case "word-burst": return `${score} words`;
    case "sprint": return `${score} correct`;
  }
}

/** +12% / −5% (positive means better). */
export function formatChange(fraction: number): string {
  const pct = Math.round(fraction * 100);
  return `${pct >= 0 ? "+" : "−"}${Math.abs(pct)}%`;
}
