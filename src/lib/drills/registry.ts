import type { DrillDef, DrillId, LevelTable, Skill } from "./types";
import chainLevels from "./chain/levels.json";
import patternLevels from "./pattern/levels.json";
import wordBurstLevels from "./word-burst/levels.json";
import snapLevels from "./snap/levels.json";
import sprintLevels from "./sprint/levels.json";
import typingLevels from "./typing/levels.json";

/** Also the order of the baseline and checkpoint tests. Typing came later (owner request, 2026-12-13). */
export const DRILL_ORDER: DrillId[] = ["chain", "pattern", "word-burst", "snap", "sprint", "typing"];

/** The order the skills are shown in on the front page (the brain's boxes and the Training section). */
export const SKILL_ORDER: readonly Skill[] = ["thinking", "reaction", "memory", "arithmetic", "language", "typing"];

export const SKILL_LABEL: Record<Skill, string> = {
  memory: "Memory", thinking: "Thinking", language: "Language", reaction: "Reaction", arithmetic: "Arithmetic", typing: "Typing",
};

export const DRILLS: Record<DrillId, DrillDef> = {
  chain: {
    id: "chain", skill: "memory", name: "Chain",
    higherIsBetter: true, estimatedSeconds: 120, table: chainLevels as LevelTable,
  },
  pattern: {
    id: "pattern", skill: "thinking", name: "Pattern",
    higherIsBetter: true, estimatedSeconds: 150, table: patternLevels as LevelTable,
  },
  "word-burst": {
    id: "word-burst", skill: "language", name: "Word Burst",
    higherIsBetter: true, estimatedSeconds: 75, table: wordBurstLevels as LevelTable,
  },
  snap: {
    id: "snap", skill: "reaction", name: "Snap",
    higherIsBetter: false, estimatedSeconds: 60, table: snapLevels as LevelTable,
  },
  sprint: {
    id: "sprint", skill: "arithmetic", name: "Sprint",
    higherIsBetter: true, estimatedSeconds: 130, table: sprintLevels as LevelTable,
  },
  typing: {
    id: "typing", skill: "typing", name: "Keys",
    higherIsBetter: true, estimatedSeconds: 80, table: typingLevels as LevelTable,
  },
};

/** True for a drill Wipe has now (saved rows can name drills that were removed, like Pattern). */
export const isDrillId = (v: unknown): v is DrillId => typeof v === "string" && (DRILL_ORDER as string[]).includes(v);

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
