import type { Rng } from "@/lib/random";

/**
 * Typing (Monkeytype-style): type common English words for a set time. The standard test is the
 * top 200 words of the NGSL for 60 seconds. Levels widen the word pool (rarer words) and the time.
 */
export type TypingParams = { pool: number; seconds: number };

/** The NGSL words, most common first (public/words/typing.txt). */
export async function loadTypingWords(): Promise<string[]> {
  const res = await fetch("/words/typing.txt");
  if (!res.ok) throw new Error("Could not load the word list. Check your connection and try again.");
  return (await res.text()).split("\n").map((w) => w.trim()).filter(Boolean);
}

/** `count` random words from the `pool` most common ones, never the same word twice in a row. */
export function pickWords(rng: Rng, words: readonly string[], pool: number, count: number): string[] {
  const from = words.slice(0, Math.max(2, Math.min(pool, words.length)));
  const out: string[] = [];
  while (out.length < count) {
    const w = from[Math.floor(rng() * from.length)];
    if (w !== out[out.length - 1]) out.push(w);
  }
  return out;
}

export type CharState = "correct" | "wrong" | "extra" | "pending";

/** How to show each letter of a word: typed right, typed wrong, typed beyond the word, or still to type. */
export function charStates(target: string, typed: string): { ch: string; state: CharState }[] {
  const out: { ch: string; state: CharState }[] = [];
  for (let i = 0; i < target.length; i++) {
    out.push({ ch: target[i], state: i >= typed.length ? "pending" : typed[i] === target[i] ? "correct" : "wrong" });
  }
  for (let i = target.length; i < typed.length; i++) out.push({ ch: typed[i], state: "extra" });
  return out;
}

/** Most extra letters allowed past the end of a word (as in Monkeytype), so a stuck key cannot run away. */
export const MAX_EXTRA = 10;

/**
 * Keystrokes made going from `prev` to `next` in the current word: letters added at the end (or
 * after a changed part, e.g. a phone's autocorrect) count, and each is right if it matches the
 * target letter in that place. Deleting is not a keystroke here.
 */
export function keystrokes(prev: string, next: string, target: string): { total: number; correct: number } {
  let k = 0;
  while (k < prev.length && k < next.length && prev[k] === next[k]) k++;
  let correct = 0;
  for (let i = k; i < next.length; i++) if (next[i] === target[i]) correct++;
  return { total: next.length - k, correct };
}

export interface TypedWord { target: string; typed: string }

/**
 * Speed and accuracy, Monkeytype-style.
 * - wpm (net): characters of words typed exactly right, plus the space after each, plus the right
 *   start of the word in progress, divided by 5 per minute.
 * - raw: every character typed (and spaces), divided by 5 per minute.
 * - accuracy: right keystrokes / all keystrokes (null if none).
 */
export function typingStats(
  done: readonly TypedWord[],
  current: TypedWord | null,
  keys: { total: number; correct: number },
  elapsedMs: number,
): { wpm: number; raw: number; accuracy: number | null } {
  const minutes = Math.max(elapsedMs, 1) / 60_000;
  let good = 0, all = 0;
  for (const w of done) {
    all += w.typed.length + 1;
    if (w.typed === w.target) good += w.target.length + 1;
  }
  if (current) {
    all += current.typed.length;
    if (current.target.startsWith(current.typed)) good += current.typed.length;
  }
  return {
    wpm: good / 5 / minutes,
    raw: all / 5 / minutes,
    accuracy: keys.total === 0 ? null : keys.correct / keys.total,
  };
}
