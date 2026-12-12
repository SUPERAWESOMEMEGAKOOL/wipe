export const CHECKPOINT_DAYS = 28;
const DAY_MS = 24 * 60 * 60 * 1000;

/** True when at least 28 days have passed since the last baseline or checkpoint. */
export function checkpointDue(lastBatteryAt: Date, now: Date): boolean {
  return now.getTime() - lastBatteryAt.getTime() >= CHECKPOINT_DAYS * DAY_MS;
}

export function nextCheckpointNumber(existing: number[]): number {
  return existing.length === 0 ? 1 : Math.max(...existing) + 1;
}
