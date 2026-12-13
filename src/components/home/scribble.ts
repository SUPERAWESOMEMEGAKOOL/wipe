/** A small seeded random number generator (mulberry32): the same seed always gives the same scribble. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * An SVG path for a circle (or ellipse) scribbled by hand: the pen goes round two to three times,
 * never on the same line, with uneven bumps and a wandering, shaky hand, and the ends overshoot. Centre (cx, cy), radii rx and ry
 * (pixels). Draw it with a stroke and no fill.
 */
export function scribblePath(rx: number, ry: number, seed: number, cx = 0, cy = 0): string {
  if (rx <= 0 || ry <= 0) return "";
  const rand = seeded(seed);
  const turns = 1.8 + rand() * 1.0;
  const steps = Math.round(turns * 26);
  const start = rand() * Math.PI * 2;
  // Uneven bumps: two slow waves and one fast, shaky one, each with a random phase.
  const w1 = 2 + Math.floor(rand() * 3), p1 = rand() * Math.PI * 2;
  const w2 = 4 + Math.floor(rand() * 4), p2 = rand() * Math.PI * 2;
  const w3 = 9 + Math.floor(rand() * 6), p3 = rand() * Math.PI * 2;
  // Each loop drifts in or out and sideways, so the loops sit clearly apart.
  const drift = (rand() - 0.5) * 0.24;
  const shiftX = (rand() - 0.5) * rx * 0.16, shiftY = (rand() - 0.5) * ry * 0.16;

  const pts: [number, number][] = [];
  let jitter = 0;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; // 0 → 1 along the whole stroke
    const a = start + u * turns * Math.PI * 2;
    // A random walk, so the hand wanders for a while rather than shaking at random every step.
    jitter = jitter * 0.6 + (rand() - 0.5) * 0.09;
    const k = 1 + 0.08 * Math.sin(w1 * a + p1) + 0.05 * Math.sin(w2 * a + p2) + 0.025 * Math.sin(w3 * a + p3) + drift * u + jitter;
    pts.push([cx + shiftX * u + rx * k * Math.cos(a), cy + shiftY * u + ry * k * Math.sin(a)]);
  }

  // Smooth curve through the points (Catmull-Rom, as cubic Béziers).
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}
