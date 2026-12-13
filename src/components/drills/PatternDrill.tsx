"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useState } from "react";
import { maxLevel } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import {
  CORRECT_OPTION, PRACTICE_ITEM, SECONDS_PER_ITEM, baselineSet, imageUrl, levelOf, optionOrder, trainingPool,
  type OptionId,
} from "@/lib/drills/pattern/pattern";
import { createStaircase, stepStaircase, type StaircaseState } from "@/lib/engine/staircase";
import { shouldEndEarly } from "@/lib/engine/fatigue";
import { createRng, pick, type Rng } from "@/lib/random";
import type { DrillProps, DrillResult, TrialRecord } from "@/lib/drills/types";
import { nowMs } from "@/lib/time";
import { finishOnce } from "@/lib/drills/finish-once";
import { DrillFrame } from "@/components/drill/DrillFrame";

const TRAINING_TRIALS = 12;

type Shown = { item: number; order: OptionId[] };

export function PatternDrill(props: DrillProps) {
  const timed = props.mode === "baseline" || props.mode === "standard";
  return (
    <DrillFrame drillId="pattern" mode={props.mode} level={props.level}
      instructions={`Each puzzle is a 3×3 grid with one empty square. Find the rule and pick the piece that completes the grid.${timed ? ` You have up to ${SECONDS_PER_ITEM} seconds for each puzzle. If time runs out, the test goes to the next puzzle.` : ""} Puzzles from the MaRs-IB (Chierchia et al., 2019).`}>
      <PatternRun {...props} />
    </DrillFrame>
  );
}

/** A training item at this level that was not shown yet in this run (repeats only when the level runs out). */
function nextTrainingItem(rng: Rng, level: number, used: number[]): Shown {
  const pool = trainingPool(level);
  const fresh = pool.filter((i) => !used.includes(i));
  return { item: pick(rng, fresh.length ? fresh : pool), order: optionOrder(rng) };
}

function PatternRun({ mode, level, onFinish }: DrillProps) {
  const fixedSet = mode === "baseline" || mode === "standard";
  const startLevel = Math.min(levelForMode("pattern", mode, level), maxLevel("pattern"));
  const total = fixedSet ? 12 : mode === "practice" ? 1 : TRAINING_TRIALS;

  const [startedAtMs] = useState(() => Date.now());
  const [rng] = useState(() => createRng(Date.now()));
  const [fixed] = useState<Shown[]>(() => (fixedSet ? baselineSet() : []));
  const [stair, setStair] = useState<StaircaseState>(() => createStaircase(startLevel, 1, maxLevel("pattern")));
  const [shown, setShown] = useState<Shown>(() =>
    fixedSet ? fixed[0]
      : mode === "practice" ? { item: PRACTICE_ITEM, order: optionOrder(rng) }
        : nextTrainingItem(rng, startLevel, []));
  const [trials, setTrials] = useState<TrialRecord[]>([]);
  const [shownAt, setShownAt] = useState(() => Date.now());
  const [guard] = useState(() => finishOnce((r: DrillResult, cb: (r: DrillResult) => void) => cb(r)));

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
    if (guard.done()) return;
    const now = nowMs();
    const correct = chosen === CORRECT_OPTION;
    const all = [...trials, {
      index: trials.length, level: fixedSet ? levelOf(shown.item) : stair.level, correct, rtMs: now - shownAt,
      data: { item: shown.item, order: shown.order, chosen, timedOut: chosen === null }, at: now - startedAtMs,
    }];
    setTrials(all);

    const nextStair = fixedSet || mode === "practice" ? stair : stepStaircase(stair, correct);
    const endedEarly = mode === "training" && shouldEndEarly(all, startLevel);
    if (endedEarly || all.length >= total) return finish(all, endedEarly, nextStair.level);

    setStair(nextStair);
    setShown(fixedSet ? fixed[all.length] : nextTrainingItem(rng, nextStair.level, all.map((t) => t.data.item as number)));
    setShownAt(nowMs());
  }

  const onTimeout = useEffectEvent(() => choose(null));
  useEffect(() => {
    if (!fixedSet) return;
    const id = setTimeout(onTimeout, SECONDS_PER_ITEM * 1000);
    return () => clearTimeout(id);
  }, [fixedSet, trials.length]);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-gray-600">Puzzle {trials.length + 1} / {total}</p>
      <Image src={imageUrl(shown.item, "M")} alt={`Puzzle ${shown.item}: a 3×3 grid with the bottom-right square empty`}
        width={384} height={384} unoptimized priority className="mx-auto w-full max-w-xs rounded border border-gray-300" />
      <p>Which piece completes the grid?</p>
      <div className="grid grid-cols-4 gap-2">
        {shown.order.map((opt, i) => (
          <button key={`${shown.item}-${opt}`} type="button" onClick={() => choose(opt)}
            className="rounded border border-gray-300 p-1 hover:bg-gray-100" aria-label={`Option ${i + 1}`}>
            <Image src={imageUrl(shown.item, opt)} alt="" width={128} height={128} unoptimized className="w-full" />
          </button>
        ))}
      </div>
    </div>
  );
}
