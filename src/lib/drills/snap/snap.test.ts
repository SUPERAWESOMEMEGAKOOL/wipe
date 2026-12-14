import { expect, test } from "vitest";
import { isValidTrial, randomForeperiod, scoreSnap } from "./snap";
import { createRng } from "@/lib/random";

const rt = (rtMs: number) => ({ rtMs, falseStart: false });
const fs = { rtMs: null, falseStart: true };

test("median of valid trials, anticipations and false starts counted", () => {
  expect(scoreSnap([rt(250), rt(300), rt(90), fs, rt(280)])).toEqual({
    medianRtMs: 280, validCount: 3, falseStarts: 1, anticipations: 1,
  });
});

test("no valid trials gives null, not NaN", () => {
  expect(scoreSnap([fs, fs, rt(50)]).medianRtMs).toBeNull();
  expect(scoreSnap([]).medianRtMs).toBeNull();
});

test("100 ms is valid, 99 ms is not", () => {
  expect(isValidTrial(rt(100))).toBe(true);
  expect(isValidTrial(rt(99))).toBe(false);
});

test("foreperiod stays within bounds", () => {
  const rng = createRng(4);
  for (let i = 0; i < 1000; i++) {
    const f = randomForeperiod(rng, 1500, 3500);
    expect(f).toBeGreaterThanOrEqual(1500);
    expect(f).toBeLessThanOrEqual(3500);
  }
});

import { snapRunOutcome, MIN_VALID_FOR_TEST } from "./snap";

test("keeps going until the target of valid tries", () => {
  expect(snapRunOutcome([rt(250), rt(260)], 7, "baseline")).toBe("continue");
  expect(snapRunOutcome(Array(7).fill(rt(250)), 7, "baseline")).toBe("finish");
});

test("baseline with too few valid tries after the cap restarts, never saves", () => {
  const tries = [rt(250), ...Array(20).fill(fs)];
  expect(snapRunOutcome(tries, 7, "baseline")).toBe("restart");
  expect(snapRunOutcome(tries, 7, "standard")).toBe("restart");
  expect(MIN_VALID_FOR_TEST).toBe(5);
});

test("training may finish at the cap with a few valid tries, but not with none", () => {
  expect(snapRunOutcome([rt(250), ...Array(20).fill(fs)], 7, "training")).toBe("finish");
  expect(snapRunOutcome(Array(21).fill(fs), 7, "training")).toBe("restart");
});

test("every Snap level uses 5 tries, like Human Benchmark", async () => {
  const { DRILLS } = await import("@/lib/drills/registry");
  for (const l of DRILLS.snap.table.levels) expect(l.trials).toBe(5);
});

import { snapAccuracy } from "./snap";

test("accuracy is valid tries out of all tries (false starts and anticipations are misses)", () => {
  expect(snapAccuracy([rt(250), rt(260), fs, rt(50)])).toBe(0.5);
  expect(snapAccuracy(Array(5).fill(rt(250)))).toBe(1);
  expect(snapAccuracy([])).toBeNull();
});

import { onShown, reactionTimeMs } from "./snap";

/** Fake requestAnimationFrame: callbacks wait until the test runs the next frame. */
function fakeFrames() {
  let queue: { id: number; cb: (t: number) => void }[] = [];
  let nextId = 1;
  return {
    raf: (cb: (t: number) => void) => { const id = nextId++; queue.push({ id, cb }); return id; },
    cancel: (id: number) => { queue = queue.filter((q) => q.id !== id); },
    frame: (t: number) => { const run = queue; queue = []; for (const q of run) q.cb(t); },
  };
}

test("green counts as shown at the frame after the one that paints it", () => {
  const f = fakeFrames();
  const shown: number[] = [];
  onShown(f.raf, f.cancel, (t) => shown.push(t));
  f.frame(1000); // this frame paints green
  expect(shown).toEqual([]);
  f.frame(1016.7); // next frame: green is on screen
  expect(shown).toEqual([1016.7]);
  f.frame(1033.4);
  expect(shown).toEqual([1016.7]);
});

test("cancelling stops the measurement at either frame", () => {
  for (const framesBeforeCancel of [0, 1]) {
    const f = fakeFrames();
    const shown: number[] = [];
    const cancel = onShown(f.raf, f.cancel, (t) => shown.push(t));
    for (let i = 0; i < framesBeforeCancel; i++) f.frame(1000 + i);
    cancel();
    f.frame(2000);
    f.frame(3000);
    expect(shown).toEqual([]);
  }
});

test("reaction time is press minus shown, and a press before green is measured is an anticipation", () => {
  expect(reactionTimeMs(1016.7, 1260.2)).toBe(244);
  expect(reactionTimeMs(null, 1260)).toBe(0);
  expect(isValidTrial({ rtMs: reactionTimeMs(null, 1260), falseStart: false })).toBe(false);
  expect(reactionTimeMs(1016.7, 1010)).toBe(0);
});

import { isPrimaryPress } from "./snap";

test("only a primary press counts (left click, touch, pen); right and middle clicks do not", () => {
  expect(isPrimaryPress({ button: 0, ctrlKey: false })).toBe(true);
  expect(isPrimaryPress({ button: 2, ctrlKey: false })).toBe(false);
  expect(isPrimaryPress({ button: 1, ctrlKey: false })).toBe(false);
  // Ctrl-click opens the context menu on a Mac, like a right click.
  expect(isPrimaryPress({ button: 0, ctrlKey: true })).toBe(false);
});

test("the daily test adds 50 ms for each early tap (on red, or a guess under 100 ms)", async () => {
  const { snapTestScore, EARLY_TAP_PENALTY_MS } = await import("./snap");
  expect(EARLY_TAP_PENALTY_MS).toBe(50);
  const tries = [250, 260, 270, 280, 290].map((rtMs) => ({ rtMs, falseStart: false }));
  expect(snapTestScore(tries, "standard")).toBe(270);
  const early = [...tries, { rtMs: null, falseStart: true }, { rtMs: 60, falseStart: false }];
  expect(snapTestScore(early, "standard")).toBe(370);
  // Baseline and checkpoints keep the old rule, so they stay comparable with Day One.
  expect(snapTestScore(early, "baseline")).toBe(270);
  expect(snapTestScore([], "standard")).toBeNull();
});
