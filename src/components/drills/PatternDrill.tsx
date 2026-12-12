"use client";

import { useState } from "react";
import { getLevelParams, maxLevel } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import { baselinePuzzles, generatePuzzle, type PatternParams, type Puzzle } from "@/lib/drills/pattern/pattern";
import { createStaircase, stepStaircase, type StaircaseState } from "@/lib/engine/staircase";
import { shouldEndEarly } from "@/lib/engine/fatigue";
import { createRng, type Rng } from "@/lib/random";
import type { DrillProps, DrillResult, TrialRecord } from "@/lib/drills/types";
import { nowMs } from "@/lib/time";
import { finishOnce } from "@/lib/drills/finish-once";
import { DrillFrame } from "@/components/drill/DrillFrame";
import { PatternTile } from "./PatternTile";

const TRAINING_TRIALS = 12;

export function PatternDrill(props: DrillProps) {
  return (
    <DrillFrame drillId="pattern" mode={props.mode} level={props.level}
      instructions="Each grid follows rules across its rows and columns (shape, colour, number and size). Pick the tile that completes the grid.">
      <PatternRun {...props} />
    </DrillFrame>
  );
}

const puzzleAt = (rng: Rng, level: number) => generatePuzzle(rng, getLevelParams<PatternParams>("pattern", level));

function PatternRun({ mode, level, onFinish }: DrillProps) {
  const startLevel = levelForMode("pattern", mode, level);
  const fixedSet = mode === "baseline" || mode === "standard";
  const total = fixedSet ? 12 : mode === "practice" ? 1 : TRAINING_TRIALS;

  const [startedAtMs] = useState(() => Date.now());
  const [rng] = useState(() => createRng(Date.now()));
  const [fixed] = useState(() => (fixedSet ? baselinePuzzles() : []));
  const [stair, setStair] = useState<StaircaseState>(() => createStaircase(startLevel, 1, maxLevel("pattern")));
  const [puzzle, setPuzzle] = useState<Puzzle>(() => (fixedSet ? fixed[0] : puzzleAt(rng, startLevel)));
  const [trials, setTrials] = useState<TrialRecord[]>([]);
  const [shownAt, setShownAt] = useState(() => Date.now());
  const [feedback, setFeedback] = useState<string | null>(null);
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

  function choose(i: number) {
    if (feedback || guard.done()) return;
    const now = nowMs();
    const correct = i === puzzle.answerIndex;
    const all = [...trials, {
      index: trials.length, level: fixedSet ? 0 : stair.level, correct, rtMs: now - shownAt,
      data: { rules: puzzle.rules, chosen: i, answer: puzzle.answerIndex }, at: now - startedAtMs,
    }];
    setTrials(all);

    const nextStair = fixedSet ? stair : stepStaircase(stair, correct);
    const endedEarly = !fixedSet && mode === "training" && shouldEndEarly(all, startLevel);
    const done = endedEarly || all.length >= total;

    const advance = () => {
      setFeedback(null);
      if (done) return finish(all, endedEarly, nextStair.level);
      setStair(nextStair);
      setPuzzle(fixedSet ? fixed[all.length] : puzzleAt(rng, nextStair.level));
      setShownAt(nowMs());
    };
    // No feedback in the baseline set: it is a test, not training.
    if (fixedSet) return advance();
    setFeedback(correct ? "Correct" : "Not this one");
    setTimeout(advance, 700);
  }

  const optionCols = puzzle.options.length <= 4 ? 4 : 3;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-gray-600">{trials.length + 1} / {total}{feedback ? ` · ${feedback}` : ""}</p>
      <div className="mx-auto grid w-full max-w-xs grid-cols-3 gap-1">
        {puzzle.grid.map((t, i) => <PatternTile key={i} tile={t} />)}
      </div>
      <p>Which tile goes in the gap?</p>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${optionCols}, minmax(0, 1fr))` }}>
        {puzzle.options.map((t, i) => (
          <button key={i} type="button" onClick={() => choose(i)} className="rounded p-1 hover:bg-gray-100" aria-label={`Option ${i + 1}`}>
            <PatternTile tile={t} />
          </button>
        ))}
      </div>
    </div>
  );
}
