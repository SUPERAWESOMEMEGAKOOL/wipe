"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getLevelParams, maxLevel } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import { checkResponse, createSpanTest, generateSequence, recordSpanAttempt, type SpanTest } from "@/lib/drills/chain/chain";
import { createStaircase, stepStaircase, type StaircaseState } from "@/lib/engine/staircase";
import { shouldEndEarly } from "@/lib/engine/fatigue";
import { createRng } from "@/lib/random";
import type { DrillProps, DrillResult, TrialRecord } from "@/lib/drills/types";
import { finishOnce } from "@/lib/drills/finish-once";
import { DrillFrame } from "@/components/drill/DrillFrame";

type ChainParams = { length: number; gridSize: number; showMs: number };
const TRAINING_TRIALS = 10;
const BASELINE_SHOW_MS = 500;
const GAP_MS = 250;

export function ChainDrill(props: DrillProps) {
  return (
    <DrillFrame drillId="chain" mode={props.mode} level={props.level}
      instructions={props.mode === "baseline" || props.mode === "standard" ? "Tiles light up one after another. When they stop, tap the same tiles in the same order. Each time you get it right, the sequence gets one longer. The test ends at your first mistake." : "Tiles light up one after another. When they stop, tap the same tiles in the same order."}>
      <ChainRun {...props} />
    </DrillFrame>
  );
}

/** What the next sequence looks like, by mode. */
function paramsFor(mode: DrillProps["mode"], span: SpanTest, stair: StaircaseState): ChainParams {
  if (mode === "baseline" || mode === "standard") return { length: span.length, gridSize: 3, showMs: BASELINE_SHOW_MS };
  if (mode === "practice") return { length: 2, gridSize: 3, showMs: BASELINE_SHOW_MS };
  return getLevelParams<ChainParams>("chain", stair.level);
}

function ChainRun({ mode, level, onFinish }: DrillProps) {
  const startLevel = levelForMode("chain", mode, level);
  const isSpanTest = mode === "baseline" || mode === "standard";

  const [startedAtMs] = useState(() => Date.now());
  const [rng] = useState(() => createRng(Date.now()));
  const span = useRef<SpanTest>(createSpanTest());
  const stair = useRef<StaircaseState>(createStaircase(startLevel, 1, maxLevel("chain")));
  const trials = useRef<TrialRecord[]>([]);
  const shownAt = useRef(0);
  const [params, setParams] = useState<ChainParams>(() => paramsFor(mode, createSpanTest(), createStaircase(startLevel, 1, maxLevel("chain"))));
  const [sequence, setSequence] = useState<number[]>(() => generateSequence(rng, params.length, params.gridSize));
  const [lit, setLit] = useState<number | null>(null);
  const [taps, setTaps] = useState<number[]>([]);
  const [showing, setShowing] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [guard] = useState(() => finishOnce((r: DrillResult, cb: (r: DrillResult) => void) => cb(r)));

  // Play the sequence.
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    sequence.forEach((tile, i) => {
      timers.push(setTimeout(() => setLit(tile), i * (params.showMs + GAP_MS) + 400));
      timers.push(setTimeout(() => setLit(null), i * (params.showMs + GAP_MS) + 400 + params.showMs));
    });
    timers.push(setTimeout(() => {
      setShowing(false);
      shownAt.current = Date.now();
    }, sequence.length * (params.showMs + GAP_MS) + 400));
    return () => timers.forEach(clearTimeout);
  }, [sequence, params.showMs]);

  const finish = useCallback((endedEarly: boolean) => {
    const t = trials.current;
    const correctLengths = t.filter((x) => x.correct).map((x) => Number(x.data.length));
    const score = isSpanTest ? span.current.longestCorrect : correctLengths.length ? Math.max(...correctLengths) : 0;
    guard(buildResult({
      drillId: "chain", mode, levelStart: startLevel, levelEnd: isSpanTest ? startLevel : stair.current.level,
      score, accuracy: isSpanTest || t.length === 0 ? null : t.filter((x) => x.correct).length / t.length,
      medianRtMs: null, endedEarly, trials: t, startedAtMs, endedAtMs: Date.now(),
    }), onFinish);
  }, [guard, isSpanTest, mode, onFinish, startLevel, startedAtMs]);

  const endTrial = useCallback((correct: boolean, tapped: number[]) => {
    const now = Date.now();
    trials.current.push({
      index: trials.current.length, level: isSpanTest ? startLevel : stair.current.level, correct,
      rtMs: now - shownAt.current, data: { length: sequence.length, sequence, taps: tapped }, at: now - startedAtMs,
    });
    // No right/wrong message: the next sequence (or the end) is the only signal.
    setFeedback("…");

    let done = false;
    let endedEarly = false;
    if (mode === "practice") done = true;
    else if (isSpanTest) {
      span.current = recordSpanAttempt(span.current, correct);
      done = span.current.done;
    } else {
      stair.current = stepStaircase(stair.current, correct);
      endedEarly = shouldEndEarly(trials.current, startLevel);
      done = endedEarly || trials.current.length >= TRAINING_TRIALS;
    }

    setTimeout(() => {
      if (done) return finish(endedEarly);
      const next = paramsFor(mode, span.current, stair.current);
      setParams(next);
      setSequence(generateSequence(rng, next.length, next.gridSize));
      setTaps([]);
      setShowing(true);
      setFeedback("");
    }, 800);
  }, [finish, isSpanTest, mode, rng, sequence, startLevel, startedAtMs]);

  function onTile(i: number) {
    if (showing || feedback || guard.done()) return;
    const next = [...taps, i];
    setTaps(next);
    setLit(i);
    setTimeout(() => setLit(null), 150);
    const r = checkResponse(sequence, next);
    if (r !== "incomplete") endTrial(r === "correct", next);
  }

  const size = params.gridSize;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
        Length {sequence.length} · {showing ? "Watch…" : feedback ? "" : `Your turn (${taps.length}/${sequence.length})`}
      </p>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
        {Array.from({ length: size * size }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Tile ${i + 1}`}
            // aria-disabled, not disabled: a disabled button drops keyboard focus while the sequence plays.
            aria-disabled={showing}
            // Pointer taps answer on press (faster). Enter/Space fire a click with detail 0, so a mouse
            // click (detail ≥ 1, already handled on press) is never counted twice.
            onPointerDown={() => onTile(i)}
            onClick={(e) => { if (e.detail === 0) onTile(i); }}
            // A held Enter key repeats; only the first press counts.
            onKeyDown={(e) => { if (e.repeat) e.preventDefault(); }}
            className={// No transition on purpose: a tile lights and goes dark instantly, so timing stays exact.
            `aspect-square rounded-md outline-none focus-visible:ring-4 focus-visible:ring-gray-400 ${lit === i ? "bg-gray-900" : "bg-gray-100 hover:bg-gray-200"}`}
          />
        ))}
      </div>
    </div>
  );
}
