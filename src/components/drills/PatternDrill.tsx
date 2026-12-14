"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { maxLevel } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import {
  CORRECT_OPTION, PRACTICE_ITEM, dailySet, SECONDS_PER_ITEM, baselineSet, imageUrl, itemImageUrls, levelOf, nextCandidates,
  nextTrainingItem, optionOrder, type OptionId, type Shown,
} from "@/lib/drills/pattern/pattern";
import { createStaircase, type StaircaseState } from "@/lib/engine/staircase";
import { shouldEndEarly } from "@/lib/engine/fatigue";
import { createRng } from "@/lib/random";
import { dayKey } from "@/lib/engine/today-fill";
import { areLoaded, preloadImages } from "@/lib/preload";
import type { DrillProps, DrillResult, TrialRecord } from "@/lib/drills/types";
import { nowMs } from "@/lib/time";
import { finishOnce } from "@/lib/drills/finish-once";
import { DrillFrame } from "@/components/drill/DrillFrame";
import { Button } from "@/components/ui";

const TRAINING_TRIALS = 12;

export function PatternDrill(props: DrillProps) {
  const timed = props.mode === "baseline" || props.mode === "standard";
  return (
    <DrillFrame drillId="pattern" mode={props.mode} level={props.level}
      instructions={`Each puzzle is a 3×3 grid with one empty square. Find the rule and pick the piece that completes the grid.${timed ? ` You have up to ${SECONDS_PER_ITEM} seconds for each puzzle. If time runs out, the test goes to the next puzzle.` : ""} Puzzles from the MaRs-IB (Chierchia et al., 2019).`}>
      <PatternRun {...props} />
    </DrillFrame>
  );
}

function PatternRun({ mode, level, onFinish }: DrillProps) {
  const fixedSet = mode === "baseline" || mode === "standard";
  const training = mode === "training";
  const startLevel = Math.min(levelForMode("pattern", mode, level), maxLevel("pattern"));
  const total = fixedSet ? 12 : mode === "practice" ? 1 : TRAINING_TRIALS;

  const [startedAtMs] = useState(() => Date.now());
  const [rng] = useState(() => createRng(Date.now()));
  // The baseline and checkpoints use the fixed test set; the daily test gets fresh items each day.
  const [fixed] = useState<Shown[]>(() => (mode === "baseline" ? baselineSet() : mode === "standard" ? dailySet(dayKey(new Date())) : []));
  const [stair, setStair] = useState<StaircaseState>(() => createStaircase(startLevel, 1, maxLevel("pattern")));
  const [shown, setShown] = useState<Shown>(() =>
    fixedSet ? fixed[0]
      : mode === "practice" ? { item: PRACTICE_ITEM, order: optionOrder(rng) }
        : nextTrainingItem(rng, startLevel, []));
  /** Training: the next item after a right and after a wrong answer, picked ahead so both can be preloaded. */
  const [next, setNext] = useState(() => (training ? nextCandidates(rng, stair, [shown.item]) : null));
  const [trials, setTrials] = useState<TrialRecord[]>([]);
  // A puzzle whose images have already loaded is shown at once, with no "Loading puzzle…" step in between.
  const [shownAt, setShownAt] = useState(() => (areLoaded(itemImageUrls(shown.item)) ? Date.now() : 0));
  /** The puzzle (by index) whose images are all loaded. Its clock starts only then. */
  const [readyIndex, setReadyIndex] = useState<number | null>(() => (areLoaded(itemImageUrls(shown.item)) ? 0 : null));
  /** The same as readyIndex, for the image-loading callback (which must not restart a clock already running). */
  const readyRef = useRef<number | null>(readyIndex);
  function markReady(i: number, at: number) {
    readyRef.current = i;
    setReadyIndex(i);
    setShownAt(at);
  }
  const [failedIndex, setFailedIndex] = useState<number | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [guard] = useState(() => finishOnce((r: DrillResult, cb: (r: DrillResult) => void) => cb(r)));

  const index = trials.length;
  const ready = readyIndex === index;

  // Show the puzzle, and start its clock, only once the grid and all 4 options have loaded,
  // so a slow connection does not eat into the 30 seconds.
  useEffect(() => {
    let live = true;
    preloadImages(itemImageUrls(shown.item)).then(
      () => { if (live && readyRef.current !== index) markReady(index, nowMs()); },
      () => { if (live) setFailedIndex(index); },
    );
    return () => { live = false; };
  }, [shown, index, loadAttempt]);

  // While the user works on this puzzle, load the next one (training: both possible next ones).
  useEffect(() => {
    if (!ready) return;
    const upcoming = fixedSet ? fixed.slice(index + 1, index + 2) : next ? [next.correct.shown, next.wrong.shown] : [];
    // A failure here is fine: the puzzle is loaded again (with a retry) when it is shown.
    for (const s of upcoming) preloadImages(itemImageUrls(s.item)).catch(() => {});
  }, [ready, fixedSet, fixed, index, next]);

  function finish(all: TrialRecord[], endedEarly: boolean, endLevel: number) {
    const correct = all.filter((t) => t.correct);
    const score = fixedSet ? correct.length : correct.length ? Math.max(...correct.map((t) => t.level)) : 0;
    guard(buildResult({
      drillId: "pattern", mode, levelStart: startLevel, levelEnd: endLevel, score,
      accuracy: all.length ? correct.length / all.length : null, medianRtMs: null, endedEarly,
      trials: all, startedAtMs, endedAtMs: nowMs(),
    }), onFinish);
  }

  /** chosen = null means the time ran out (counts as wrong). No right/wrong message is shown. */
  function choose(chosen: OptionId | null) {
    if (guard.done() || !ready) return;
    const now = nowMs();
    const correct = chosen === CORRECT_OPTION;
    const all = [...trials, {
      index, level: fixedSet ? levelOf(shown.item) : stair.level, correct, rtMs: now - shownAt,
      data: { item: shown.item, order: shown.order, chosen, timedOut: chosen === null }, at: now - startedAtMs,
    }];
    setTrials(all);

    const upcoming = training && next ? next[correct ? "correct" : "wrong"] : null;
    const nextStair = upcoming ? upcoming.stair : stair;
    const endedEarly = training && shouldEndEarly(all, startLevel);
    if (endedEarly || all.length >= total) return finish(all, endedEarly, nextStair.level);

    setStair(nextStair);
    const nextShown = upcoming ? upcoming.shown : fixed[all.length];
    setShown(nextShown);
    if (upcoming) setNext(nextCandidates(rng, nextStair, [...all.map((t) => t.data.item as number), upcoming.shown.item]));
    // Usually the next puzzle was loaded in the background: show it, and start its clock, right away.
    if (areLoaded(itemImageUrls(nextShown.item))) markReady(all.length, nowMs());
  }

  const onTimeout = useEffectEvent(() => choose(null));
  useEffect(() => {
    if (!fixedSet || !ready) return;
    const id = setTimeout(onTimeout, SECONDS_PER_ITEM * 1000);
    return () => clearTimeout(id);
  }, [fixedSet, ready, index]);

  if (failedIndex === index && !ready) {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">This puzzle could not be loaded. Check your connection. The timer has not started.</p>
        <Button onClick={() => { setFailedIndex(null); setLoadAttempt((a) => a + 1); }}>Try again</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">Puzzle {index + 1} / {total}</p>
      {ready ? (
        <>
          <Image src={imageUrl(shown.item, "M")} alt={`Puzzle ${shown.item}: a 3×3 grid with the bottom-right square empty`}
            width={384} height={384} unoptimized priority className="mx-auto w-full max-w-xs rounded-md border border-gray-200" />
          <p>Which piece completes the grid?</p>
          <div className="grid grid-cols-4 gap-2">
            {shown.order.map((opt, i) => (
              <button key={`${shown.item}-${opt}`} type="button" onClick={() => choose(opt)}
                className="rounded-md border border-gray-200 bg-white p-1 transition-colors duration-150 hover:border-gray-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400" aria-label={`Option ${i + 1}`}>
                <Image src={imageUrl(shown.item, opt)} alt="" width={128} height={128} unoptimized className="w-full" />
              </button>
            ))}
          </div>
        </>
      ) : (
        <p aria-live="polite" className="mx-auto flex aspect-square w-full max-w-xs items-center justify-center rounded-md border border-gray-200 text-sm text-gray-400">
          Loading puzzle…
        </p>
      )}
    </div>
  );
}
