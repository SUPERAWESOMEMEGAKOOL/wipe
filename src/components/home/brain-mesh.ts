import { BufferGeometry, IcosahedronGeometry, Vector3 } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * A brain drawn as a network ("plexus"): points scattered over a brain-shaped surface, each joined
 * to its nearest neighbours. Made in code (no downloaded model, so nothing to license).
 * Front is +z, up is +y, the person's left is −x.
 */

// ---- Perlin noise (Ken Perlin's improved noise; fixed permutation so the brain is always the same) ----
const P = (() => {
  const p = Array.from({ length: 256 }, (_, i) => i);
  let s = 1234567;
  for (let i = 255; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  return [...p, ...p];
})();
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + t * (b - a);
function grad(h: number, x: number, y: number, z: number) {
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}
export function noise(x: number, y: number, z: number): number {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z);
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  return lerp(
    lerp(lerp(grad(P[AA] & 15, x, y, z), grad(P[BA] & 15, x - 1, y, z), u),
      lerp(grad(P[AB] & 15, x, y - 1, z), grad(P[BB] & 15, x - 1, y - 1, z), u), v),
    lerp(lerp(grad(P[AA + 1] & 15, x, y, z - 1), grad(P[BA + 1] & 15, x - 1, y, z - 1), u),
      lerp(grad(P[AB + 1] & 15, x, y - 1, z - 1), grad(P[BB + 1] & 15, x - 1, y - 1, z - 1), u), v),
    w,
  );
}

/** A small seeded random number generator (mulberry32), so the network is the same on every visit. */
export function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shape(detail: number, f: (n: Vector3) => Vector3): BufferGeometry {
  const ico = new IcosahedronGeometry(1, detail);
  ico.deleteAttribute("normal");
  ico.deleteAttribute("uv");
  const g = mergeVertices(ico);
  const pos = g.getAttribute("position");
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const out = f(v.clone().normalize());
    pos.setXYZ(i, out.x, out.y, out.z);
  }
  return g;
}

/** One cerebral hemisphere: smooth, with the groove above the temporal lobe. side = −1 (left) or 1 (right). */
function hemisphere(side: -1 | 1, detail = 16): BufferGeometry {
  return shape(detail, (n) => {
    let x = n.x * 0.5, y = n.y * 0.52;
    const z = n.z * 0.8;
    if (x * side < 0) x *= 0.35; // flat inner (medial) side
    if (y < 0) y *= 0.72; // flatter underside
    x *= 1 - 0.18 * Math.max(0, n.z) ** 2; // narrower frontal pole
    // Temporal lobe: a bulge low on the outer side, toward the front.
    const t = Math.exp(-(((n.y + 0.45) ** 2) / 0.05 + ((n.z - 0.05) ** 2) / 0.18)) * (x * side > 0 ? 1 : 0);
    x += side * t * 0.07;
    y -= t * 0.06;
    // The lateral (Sylvian) fissure, so the temporal lobe reads as its own shape.
    const fissureY = -0.13 + 0.28 * Math.max(-0.4, Math.min(0.55, z));
    const fissure = x * side > 0.15 && z > -0.45 && z < 0.55 ? 0.07 * Math.exp(-((y - fissureY) ** 2) / 0.002) : 0;
    const wobble = 0.015 * noise(x * 4 + side * 9, y * 4, z * 4); // organic, not a perfect ellipsoid
    const out = new Vector3(x, y, z);
    return out.addScaledVector(out.clone().normalize(), wobble - fissure).add(new Vector3(side * 0.19, 0, 0));
  });
}

function cerebellum(detail = 10): BufferGeometry {
  return shape(detail, (n) => new Vector3(n.x * 0.4, n.y * 0.17, n.z * 0.24).add(new Vector3(0, -0.3, -0.5)));
}

function brainstem(): BufferGeometry {
  return shape(6, (n) => new Vector3(n.x * 0.09, n.y * 0.22, n.z * 0.1).add(new Vector3(0, -0.44, -0.22)));
}

/** Random points spread evenly over a surface (each triangle gets points in proportion to its area). */
function sample(g: BufferGeometry, count: number, random: () => number): Vector3[] {
  const pos = g.getAttribute("position");
  const index = g.getIndex()!;
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const tris: { a: Vector3; b: Vector3; c: Vector3; area: number }[] = [];
  let total = 0;
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(pos, index.getX(i));
    b.fromBufferAttribute(pos, index.getX(i + 1));
    c.fromBufferAttribute(pos, index.getX(i + 2));
    const area = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).length() / 2;
    tris.push({ a: a.clone(), b: b.clone(), c: c.clone(), area });
    total += area;
  }
  const out: Vector3[] = [];
  for (let k = 0; k < count; k++) {
    let r = random() * total;
    let t = tris[tris.length - 1];
    for (const tri of tris) { r -= tri.area; if (r <= 0) { t = tri; break; } }
    let u = random(), v = random();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    out.push(t.a.clone().addScaledVector(new Vector3().subVectors(t.b, t.a), u).addScaledVector(new Vector3().subVectors(t.c, t.a), v));
  }
  g.dispose();
  return out;
}

/** The brain's surfaces as solid shapes (lower detail), for the fill that rises inside the network. */
export function brainSolids(): BufferGeometry[] {
  return [hemisphere(-1, 8), hemisphere(1, 8), cerebellum(6), brainstem()];
}

export interface Plexus {
  /** Every point (x, y, z). */
  points: Float32Array;
  /** The few larger nodes. */
  nodes: Float32Array;
  /** Line segments: pairs of points. */
  lines: Float32Array;
}

/** The brain as points and the lines joining each point to its nearest neighbours. Fewer on small screens. */
export function brainPlexus(scale = 1): Plexus {
  const random = rng(20261213);
  const pts = [
    ...sample(hemisphere(-1), Math.round(300 * scale), random),
    ...sample(hemisphere(1), Math.round(300 * scale), random),
    ...sample(cerebellum(), Math.round(60 * scale), random),
    ...sample(brainstem(), Math.round(12 * scale), random),
  ];
  // Join each point to its 4 nearest neighbours (not too far, so the outline stays clean).
  const seen = new Set<string>();
  const lines: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const near = pts
      .map((p, j) => ({ j, d: p.distanceToSquared(pts[i]) }))
      .filter((x) => x.j !== i && x.d < 0.18 ** 2)
      .sort((x, y) => x.d - y.d)
      .slice(0, 4);
    for (const { j } of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
    }
  }
  const nodes = pts.filter(() => random() < 0.16);
  return {
    points: new Float32Array(pts.flatMap((p) => [p.x, p.y, p.z])),
    nodes: new Float32Array(nodes.flatMap((p) => [p.x, p.y, p.z])),
    lines: new Float32Array(lines),
  };
}

/** Where each skill "lives" on the brain (roughly), for the lines to start from. Local coordinates. */
export const ANCHORS = {
  thinking: new Vector3(0.22, 0.32, 0.62), // frontal lobe
  language: new Vector3(-0.66, -0.12, 0.22), // left side (Broca's / Wernicke's areas)
  memory: new Vector3(0.66, -0.2, -0.02), // temporal lobe (hippocampus)
  reaction: new Vector3(-0.2, 0.5, 0.02), // motor strip on top
  arithmetic: new Vector3(0.34, 0.42, -0.42), // parietal lobe
  typing: new Vector3(0.5, 0.3, 0.12), // hand area of the motor strip, on the side
} as const;

export type AnchorName = keyof typeof ANCHORS;
