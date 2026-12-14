/** The arithmetic guide: one method per tip, practised on three problems worked out step by step. */

/** Colours mark the parts of a method: blue the first part, orange the second, green the answer. */
export type Part = "blue" | "orange" | "green";

export interface ArithStep { q: string; a: number; part: Part }

export interface ArithRound {
  /** The problem as shown, e.g. "47 + 38". */
  show: string;
  result: number;
  /** The two numbers, for the picture. */
  nums: [number, number];
  steps: ArithStep[];
}

export type ArithVisual = "blocks" | "round-up" | "count-up" | "area" | "tables";

export interface ArithTip { title: string; line: string; visual: ArithVisual; rounds: ArithRound[] }

const tensOf = (n: number) => Math.floor(n / 10) * 10;
const nextTen = (n: number) => Math.ceil(n / 10) * 10;

/** a + b: add the tens, add the ones, then put them together. */
export function plus(a: number, b: number): ArithStep[] {
  const t = tensOf(a) + tensOf(b), o = (a % 10) + (b % 10);
  return [
    { q: `${tensOf(a)} + ${tensOf(b)} =`, a: t, part: "blue" },
    { q: `${a % 10} + ${b % 10} =`, a: o, part: "orange" },
    { q: `${t} + ${o} =`, a: a + b, part: "green" },
  ];
}

/** a + b, with b just under a ten: add the ten, take back the difference. */
export function roundUp(a: number, b: number): ArithStep[] {
  const up = nextTen(b);
  return [
    { q: `${a} + ${up} =`, a: a + up, part: "blue" },
    { q: `${a + up} − ${up - b} =`, a: a + b, part: "green" },
  ];
}

/** a − b: hop from b up to the next ten, then up to a, and add the hops. */
export function countUp(a: number, b: number): ArithStep[] {
  const ten = nextTen(b);
  return [
    { q: `${b} → ${ten}: +`, a: ten - b, part: "blue" },
    { q: `${ten} → ${a}: +`, a: a - ten, part: "orange" },
    { q: `${ten - b} + ${a - ten} =`, a: a - b, part: "green" },
  ];
}

/** a × b: multiply the tens and the ones of a by b, then add. */
export function split(a: number, b: number): ArithStep[] {
  const t = tensOf(a), o = a % 10;
  return [
    { q: `${t} × ${b} =`, a: t * b, part: "blue" },
    { q: `${o} × ${b} =`, a: o * b, part: "orange" },
    { q: `${t * b} + ${o * b} =`, a: a * b, part: "green" },
  ];
}

const round = (show: string, result: number, nums: [number, number], steps: ArithStep[]): ArithRound => ({ show, result, nums, steps });

export const ARITHMETIC_TIPS: ArithTip[] = [
  {
    title: "Add the tens, then the ones",
    line: "Split both numbers, add the tens, add the ones, then put them together.",
    visual: "blocks",
    rounds: ([[47, 38], [36, 45], [58, 27]] as const).map(([a, b]) => round(`${a} + ${b}`, a + b, [a, b], plus(a, b))),
  },
  {
    title: "Round up, then take back",
    line: "When a number is just under a ten, add the ten and take back the difference.",
    visual: "round-up",
    rounds: ([[47, 39], [65, 28], [34, 49]] as const).map(([a, b]) => round(`${a} + ${b}`, a + b, [a, b], roundUp(a, b))),
  },
  {
    title: "Subtract by counting up",
    line: "Instead of taking away, hop from the smaller number up to the bigger one.",
    visual: "count-up",
    rounds: ([[92, 57], [64, 27], [83, 46]] as const).map(([a, b]) => round(`${a} − ${b}`, a - b, [a, b], countUp(a, b))),
  },
  {
    title: "Split to multiply",
    line: "Split the big number into tens and ones, multiply each part, and add.",
    visual: "area",
    rounds: ([[14, 7], [23, 6], [36, 4]] as const).map(([a, b]) => round(`${a} × ${b}`, a * b, [a, b], split(a, b))),
  },
  {
    title: "Know the tables both ways",
    line: "Division is the same table backwards: for 56 ÷ 7, ask “7 times what is 56?”",
    visual: "tables",
    rounds: ([[7, 8], [6, 7], [8, 9], [7, 12], [6, 8]] as const).flatMap(([p, q]) => [
      round(`${p} × ${q}`, p * q, [p, q], [{ q: `${p} × ${q} =`, a: p * q, part: "green" }]),
      round(`${p * q} ÷ ${p}`, q, [p, q], [{ q: `${p} × ? = ${p * q} →`, a: q, part: "green" }]),
    ]),
  },
];
