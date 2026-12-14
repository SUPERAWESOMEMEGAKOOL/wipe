/**
 * The language guide: short Word Burst-style tasks. Words send themselves as in Word Burst
 * (autoSubmitDecision). Never the baseline letter P. Nothing is scored or saved.
 */

/** Tip 1: the branches of S, filled one at a time. */
export const TREE_PREFIXES = ["sa", "se", "sh", "st", "sp"] as const;

/** Tip 2: words to find, how long a pause counts as stuck, and the groups to suggest switching to. */
export const CLUSTER_GOAL = 8;
export const STUCK_MS = 4000;
const SWITCHES = ["tr", "th", "ta", "to", "ti", "tu", "te", "tw"];

/** Tip 3: different words to find. Tip 4: short words to find, and how short. */
export const ROOT_GOAL = 4;
export const SHORT_GOAL = 5;
export const SHORT_MAX = 4;

export const LANGUAGE_TIPS = [
  { letter: "s", title: "Go through the second letter", line: "Don't wait for words to come to you. Work through sa-, se-, sh-, st-, sp-… one branch at a time." },
  { letter: "t", title: "Cluster, then switch", line: "Words come in little groups that start or sound alike. Use one up, and when you stall for a few seconds, switch." },
  { letter: "c", title: "New words, not new forms", line: "Forms of one word count once: walk, walks and walked are one word. Go for a new word instead." },
  { letter: "m", title: "Short words count too", line: "A three-letter word scores the same as a long one, and it's quicker to type." },
] as const;

/** While typing, can the input still become a word starting with `prefix`? */
export function couldReach(input: string, prefix: string): boolean {
  return prefix.startsWith(input) || input.startsWith(prefix);
}

/** The group a word belongs to: its first two letters. */
export function clusterKey(word: string): string {
  return word.toLowerCase().slice(0, 2);
}

/** A group to switch to that hasn't been used yet. */
export function nextSwitch(used: readonly string[]): string {
  return SWITCHES.find((s) => !used.includes(s)) ?? SWITCHES[0];
}

/** Base word → forms of it typed after it. */
export type Roots = ReadonlyMap<string, readonly string[]>;
export const ROOTS_EMPTY: Roots = new Map();

/** Adds a typed word: a new word, a new form of one already found (no new point), or one already typed. */
export function addRoot(roots: Roots, word: string, base: string): { roots: Roots; outcome: "new" | "form" | "used" } {
  const forms = roots.get(base);
  if (!forms) return { roots: new Map(roots).set(base, []), outcome: "new" };
  if (word === base || forms.includes(word)) return { roots, outcome: "used" };
  return { roots: new Map(roots).set(base, [...forms, word]), outcome: "form" };
}
