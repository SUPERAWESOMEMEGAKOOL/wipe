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
}

/** A training letter. Never the baseline letter, so training does not inflate "vs Day One". */
export function pickLetter(rng: Rng, tier: 1 | 2 | 3 | 4): string {
  return pick(rng, LETTER_TIERS[tier].filter((l) => l !== BASELINE_LETTER));
}

export function normaliseWord(raw: string): string {
  return raw.trim().toLowerCase();
}

export function createWordBurst(letter: string): WordBurstState {
  return { letter: letter.toLowerCase(), accepted: [], submissions: 0 };
}

/** Checks one typed word. Empty input is ignored; every other submission counts toward accuracy. */
export function submitWord(
  s: WordBurstState,
  raw: string,
  isWord: (w: string) => boolean,
): { state: WordBurstState; outcome: SubmitOutcome | null } {
  const w = normaliseWord(raw);
  if (w === "") return { state: s, outcome: null };
  const counted = { ...s, submissions: s.submissions + 1 };
  let outcome: SubmitOutcome;
  if (w.length < MIN_WORD_LENGTH) outcome = "too-short";
  else if (w[0] !== s.letter) outcome = "wrong-letter";
  else if (s.accepted.includes(w)) outcome = "duplicate";
  else if (!isWord(w)) outcome = "not-a-word";
  else return { state: { ...counted, accepted: [...s.accepted, w] }, outcome: "accepted" };
  return { state: counted, outcome };
}

export function wordBurstScore(s: WordBurstState): { score: number; accuracy: number | null } {
  return { score: s.accepted.length, accuracy: s.submissions === 0 ? null : s.accepted.length / s.submissions };
}

/** Loads the word list for one letter (browser only). */
export async function loadWordSet(letter: string): Promise<Set<string>> {
  const res = await fetch(`/words/${letter.toLowerCase()}.txt`);
  if (!res.ok) throw new Error(`Could not load the word list for "${letter}"`);
  return new Set((await res.text()).split("\n").filter(Boolean));
}
