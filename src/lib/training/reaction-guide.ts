/**
 * The reaction guide: small Snap-style tries in a box. Same rules as the Snap test (a press on red, or under
 * 100 ms after green, does not count and the try repeats). Nothing is scored or saved.
 */
import { ANTICIPATION_MS } from "@/lib/drills/snap/snap";
import { median } from "@/lib/stats";

/** The random wait on red before green. */
export const WAIT_MIN_MS = 1000;
export const WAIT_MAX_MS = 4000;

export type TryState =
  | { kind: "idle" }
  | { kind: "wait" }
  | { kind: "go"; since: number }
  | { kind: "result"; ms: number }
  | { kind: "soon"; tooFast?: boolean };

export const TRY_IDLE: TryState = { kind: "idle" };

/** A press at time `now` (ms). Starts a try from idle, a result or "too soon"; on red or too fast, the try repeats. */
export function onPress(s: TryState, now: number): { state: TryState; reaction: number | null } {
  switch (s.kind) {
    case "idle": case "result": case "soon": return { state: { kind: "wait" }, reaction: null };
    case "wait": return { state: { kind: "soon" }, reaction: null };
    case "go": {
      const ms = Math.round(now - s.since);
      if (ms < ANTICIPATION_MS) return { state: { kind: "soon", tooFast: true }, reaction: null };
      return { state: { kind: "result", ms }, reaction: ms };
    }
  }
}

/** The screen turns green at `now`, if still waiting. */
export function onGreen(s: TryState, now: number): TryState {
  return s.kind === "wait" ? { kind: "go", since: now } : s;
}

/** Medians of the first two tries and of the rest. */
export function firstVsRest(times: number[]): { first: number; rest: number } {
  return { first: median(times.slice(0, 2)) ?? 0, rest: median(times.slice(2)) ?? 0 };
}

export const REACTION_TIPS = [
  {
    title: "Be ready before the change",
    line: "Rest a finger on the key or screen, so pressing is the only movement left. Lifting your hand first costs time.",
  },
  {
    title: "React, don't guess",
    line: "The wait before green is random, so guessing the moment doesn't work. Early presses don't count: the try repeats.",
  },
  {
    title: "Your first tries are slower",
    line: "Most people are slower on the first try or two. Don't judge a test by its first press.",
  },
];
