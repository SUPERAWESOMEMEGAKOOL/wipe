/** Median of the values, or null when there are none. */
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** (to − from) / from, or null when from is 0. */
export function percentChange(from: number, to: number): number | null {
  if (from === 0) return null;
  return (to - from) / from;
}
