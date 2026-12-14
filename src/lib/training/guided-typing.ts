/**
 * A guided typing task: short strings ("rounds") typed one after another. Nothing is scored or saved; the
 * task only has to be finished to move on in the guide.
 */
export interface TaskState {
  rounds: readonly string[];
  mustFix: boolean;
  /** The round being typed; stays on the last one once done. */
  round: number;
  /** Characters of the current round typed correctly. */
  index: number;
  /** With mustFix: wrong keys typed since the last correct one, waiting for Backspace. */
  wrong: string[];
  /** Wrong keys pressed (not shown as a score; kept for the UI to react to). */
  misses: number;
  done: boolean;
}

export function startTask(rounds: readonly string[], { mustFix = false } = {}): TaskState {
  return { rounds, mustFix, round: 0, index: 0, wrong: [], misses: 0, done: rounds.length === 0 };
}

/** The key to type next, or null when done or when wrong keys must be deleted first. */
export function nextKey(s: TaskState): string | null {
  if (s.done || s.wrong.length) return null;
  return s.rounds[s.round][s.index];
}

/**
 * Applies one key ("Backspace", or a single character, lower case). A wrong key is ignored, or, with
 * mustFix, kept until deleted. Finishing a round moves to the next; finishing the last one sets done.
 */
export function press(s: TaskState, key: string): TaskState {
  if (s.done) return s;
  if (key === "Backspace") return s.wrong.length ? { ...s, wrong: s.wrong.slice(0, -1) } : s;
  if (s.wrong.length) return { ...s, wrong: [...s.wrong, key] };
  const text = s.rounds[s.round];
  if (key !== text[s.index]) {
    return s.mustFix ? { ...s, wrong: [key], misses: s.misses + 1 } : { ...s, misses: s.misses + 1 };
  }
  if (s.index + 1 < text.length) return { ...s, index: s.index + 1 };
  if (s.round + 1 < s.rounds.length) return { ...s, round: s.round + 1, index: 0 };
  return { ...s, index: text.length, done: true };
}
