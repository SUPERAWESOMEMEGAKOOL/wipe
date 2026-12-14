/** A standard QWERTY keyboard and the finger that presses each key (touch-typing layout). */

export type FingerId = "lp" | "lr" | "lm" | "li" | "ri" | "rm" | "rr" | "rp" | "th";

/** Okabe–Ito colours (colour-blind-safe); every finger also shows its name, so colour is never the only cue. */
export const FINGERS: { id: FingerId; name: string; colour: string }[] = [
  { id: "lp", name: "Left pinky", colour: "#CC79A7" },
  { id: "lr", name: "Left ring", colour: "#D55E00" },
  { id: "lm", name: "Left middle", colour: "#E69F00" },
  { id: "li", name: "Left index", colour: "#009E73" },
  { id: "ri", name: "Right index", colour: "#56B4E9" },
  { id: "rm", name: "Right middle", colour: "#0072B2" },
  { id: "rr", name: "Right ring", colour: "#7B61FF" },
  { id: "rp", name: "Right pinky", colour: "#4B5563" },
  { id: "th", name: "Thumb", colour: "#9CA3AF" },
];

export const KEY_ROWS: string[][] = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";"],
  ["z", "x", "c", "v", "b", "n", "m", ",", ".", "/"],
];

/** Finger by column: index fingers each cover two columns. */
const COLUMN_FINGER: FingerId[] = ["lp", "lr", "lm", "li", "li", "ri", "ri", "rm", "rr", "rp"];

const FINGER_OF = new Map<string, FingerId>([[" ", "th"]]);
KEY_ROWS.forEach((row) => row.forEach((k, i) => FINGER_OF.set(k, COLUMN_FINGER[i])));

/** The finger for a key (lower case, or " "); undefined for keys not on the drawn keyboard. */
export function fingerOf(key: string): FingerId | undefined {
  return FINGER_OF.get(key);
}

export const fingerById = (id: FingerId) => FINGERS.find((f) => f.id === id)!;

/** The home keys, with bumps on F and J. */
export const HOME_KEYS = ["a", "s", "d", "f", "j", "k", "l", ";"];
