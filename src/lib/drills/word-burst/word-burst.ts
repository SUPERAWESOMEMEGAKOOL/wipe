import { pick, type Rng } from "@/lib/random";

/** Letters grouped from easiest (many common words) to hardest. X is left out. */
export const LETTER_TIERS: Record<1 | 2 | 3 | 4, string[]> = {
  1: ["S", "C", "P", "B", "T", "M"],
  2: ["A", "D", "F", "G", "H", "R", "W", "L"],
  3: ["E", "I", "N", "O", "U"],
  4: ["J", "K", "Q", "V", "Y", "Z"],
};
export const BASELINE_LETTER = "P";
export const MIN_WORD_LENGTH = 2;

export type SubmitOutcome = "accepted" | "duplicate" | "wrong-letter" | "too-short" | "not-a-word";
export interface WordBurstState {
  letter: string;
  accepted: string[];
  submissions: number;
  /** Submissions that repeated a word already used. Not counted as words, and not against accuracy. */
  duplicates: number;
}

/** A training letter. Never the baseline letter, so training does not inflate "vs Day One". */
export function pickLetter(rng: Rng, tier: 1 | 2 | 3 | 4): string {
  return pick(rng, LETTER_TIERS[tier].filter((l) => l !== BASELINE_LETTER));
}

export function normaliseWord(raw: string): string {
  return raw.trim().toLowerCase();
}

export function createWordBurst(letter: string): WordBurstState {
  return { letter: letter.toLowerCase(), accepted: [], submissions: 0, duplicates: 0 };
}

/**
 * Checks one typed word. Empty input is ignored; every other submission counts toward accuracy.
 * baseOf maps an inflected form to its base form (poops → poop), so all forms of a word count once.
 * `shown` is the base form, for "poop — already used".
 */
export function submitWord(
  s: WordBurstState,
  raw: string,
  isWord: (w: string) => boolean,
  baseOf: (w: string) => string = (w) => w,
): { state: WordBurstState; outcome: SubmitOutcome | null; shown: string } {
  const w = normaliseWord(raw);
  if (w === "") return { state: s, outcome: null, shown: "" };
  const counted = { ...s, submissions: s.submissions + 1 };
  const base = isWord(w) ? baseOf(w) : w;
  let outcome: SubmitOutcome;
  if (w.length < MIN_WORD_LENGTH) outcome = "too-short";
  else if (w[0] !== s.letter) outcome = "wrong-letter";
  else if (s.accepted.includes(w) || s.accepted.includes(base)) outcome = "duplicate";
  else if (!isWord(w)) outcome = "not-a-word";
  else return { state: { ...counted, accepted: [...counted.accepted, base] }, outcome: "accepted", shown: base };
  const state = outcome === "duplicate" ? { ...counted, duplicates: counted.duplicates + 1 } : counted;
  return { state, outcome, shown: outcome === "duplicate" ? base : w };
}

/** Reads a <letter>.forms.txt file: one "inflected base" pair per line. */
export function parseForms(text: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const line of text.split("\n")) {
    const [form, base] = line.trim().split(" ");
    if (form && base) map.set(form, base);
  }
  return map;
}

/** First index in a sorted list whose word is >= w. */
function lowerBound(sorted: string[], w: string): number {
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < w) lo = mid + 1; else hi = mid;
  }
  return lo;
}

/**
 * When to submit without Enter: "now" if the input is a word and no longer word starts with it,
 * "wait" if it is a word but the user may still be typing a longer one (car → carpet), "no" otherwise.
 */
export function autoSubmitDecision(input: string, sortedWords: string[]): "now" | "wait" | "no" {
  const w = normaliseWord(input);
  if (w.length < MIN_WORD_LENGTH) return "no";
  const i = lowerBound(sortedWords, w);
  if (sortedWords[i] !== w) return "no";
  const next = sortedWords[i + 1];
  return next !== undefined && next.startsWith(w) ? "wait" : "now";
}

/**
 * Score = different words. Accuracy = accepted words out of real attempts: repeats are left out, because a
 * word sent by itself when the user retyped one they had already used is not a wrong word.
 */
export function wordBurstScore(s: WordBurstState): { score: number; accuracy: number | null } {
  const attempts = s.submissions - s.duplicates;
  return { score: s.accepted.length, accuracy: attempts === 0 ? null : s.accepted.length / attempts };
}

export interface WordData {
  /** Sorted, lower-case words for one letter. */
  sorted: string[];
  set: Set<string>;
  /** Inflected form → base form (AGID). */
  forms: Map<string, string>;
}

/** Loads the word list and the word-form list for one letter (browser only). */
export async function loadWordData(letter: string): Promise<WordData> {
  const l = letter.toLowerCase();
  const [words, forms] = await Promise.all([fetch(`/words/${l}.txt`), fetch(`/words/${l}.forms.txt`)]);
  if (!words.ok) throw new Error(`Could not load the word list for "${letter}"`);
  const sorted = (await words.text()).split("\n").filter(Boolean).sort();
  return { sorted, set: new Set(sorted), forms: forms.ok ? parseForms(await forms.text()) : new Map() };
}
