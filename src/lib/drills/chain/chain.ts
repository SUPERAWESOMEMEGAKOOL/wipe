import { randInt, type Rng } from "@/lib/random";

/** Tile indices 0…gridSize²−1, never the same tile twice in a row. */
export function generateSequence(rng: Rng, length: number, gridSize: number): number[] {
  const tiles = gridSize * gridSize;
  const seq: number[] = [];
  while (seq.length < length) {
    const t = randInt(rng, 0, tiles - 1);
    if (t !== seq[seq.length - 1]) seq.push(t);
  }
  return seq;
}

export function checkResponse(sequence: number[], taps: number[]): "correct" | "wrong" | "incomplete" {
  for (let i = 0; i < taps.length; i++) if (taps[i] !== sequence[i]) return "wrong";
  return taps.length >= sequence.length ? "correct" : "incomplete";
}

/** Baseline span test: grows by 1 after a success; ends after 2 misses at the same length. */
export interface SpanTest {
  length: number;
  missesAtLength: number;
  longestCorrect: number;
  done: boolean;
}

export function createSpanTest(): SpanTest {
  return { length: 1, missesAtLength: 0, longestCorrect: 0, done: false };
}

export function recordSpanAttempt(s: SpanTest, correct: boolean): SpanTest {
  if (s.done) return s;
  if (correct) return { length: s.length + 1, missesAtLength: 0, longestCorrect: s.length, done: false };
  const misses = s.missesAtLength + 1;
  return { ...s, missesAtLength: misses, done: misses >= 2 };
}
