import type { DrillDef, DrillId, LevelTable } from "./types";
import chainLevels from "./chain/levels.json";
import patternLevels from "./pattern/levels.json";
import wordBurstLevels from "./word-burst/levels.json";
import snapLevels from "./snap/levels.json";
import sprintLevels from "./sprint/levels.json";

export const DRILL_ORDER: DrillId[] = ["chain", "pattern", "word-burst", "snap", "sprint"];

export const DRILLS: Record<DrillId, DrillDef> = {
  chain: {
    id: "chain", skill: "memory", name: "Chain", kind: "staircase",
    higherIsBetter: true, estimatedSeconds: 120, table: chainLevels as LevelTable,
  },
  pattern: {
    id: "pattern", skill: "thinking", name: "Pattern", kind: "staircase",
    higherIsBetter: true, estimatedSeconds: 150, table: patternLevels as LevelTable,
  },
  "word-burst": {
    id: "word-burst", skill: "language", name: "Word Burst", kind: "timed",
    higherIsBetter: true, estimatedSeconds: 75, table: wordBurstLevels as LevelTable,
  },
  snap: {
    id: "snap", skill: "reaction", name: "Snap", kind: "timed",
    higherIsBetter: false, estimatedSeconds: 60, table: snapLevels as LevelTable,
  },
  sprint: {
    id: "sprint", skill: "arithmetic", name: "Sprint", kind: "timed",
    higherIsBetter: true, estimatedSeconds: 130, table: sprintLevels as LevelTable,
  },
};

export function getDrill(id: DrillId): DrillDef {
  return DRILLS[id];
}

export function maxLevel(id: DrillId): number {
  return DRILLS[id].table.levels.length;
}

/** Parameters for a level, clamped to 1..N. */
export function getLevelParams<P>(id: DrillId, level: number): P & { level: number } {
  const levels = DRILLS[id].table.levels;
  const clamped = Math.min(Math.max(Math.round(level), 1), levels.length);
  return levels[clamped - 1] as unknown as P & { level: number };
}
