/** 3-up / 1-down staircase (Levitt 1971): settles at about 79% correct. */
export interface StaircaseState {
  level: number;
  streak: number;
  min: number;
  max: number;
}

export function createStaircase(level: number, min: number, max: number): StaircaseState {
  return { level: Math.min(Math.max(level, min), max), streak: 0, min, max };
}

export function stepStaircase(s: StaircaseState, correct: boolean): StaircaseState {
  if (!correct) return { ...s, level: Math.max(s.min, s.level - 1), streak: 0 };
  if (s.streak + 1 >= 3) return { ...s, level: Math.min(s.max, s.level + 1), streak: 0 };
  return { ...s, streak: s.streak + 1 };
}
