"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { getLevelParams } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import {
  EARLY_TAP_PENALTY_MS, isPrimaryPress, isValidTrial, onShown, randomForeperiod, reactionTimeMs, scoreSnap, snapAccuracy, snapRunOutcome, snapTestScore, type SnapTrial,
} from "@/lib/drills/snap/snap";
import { createRng } from "@/lib/random";
import type { DrillProps, TrialRecord } from "@/lib/drills/types";
import { DrillFrame } from "@/components/drill/DrillFrame";

type SnapParams = { minWaitMs: number; maxWaitMs: number; trials: number };
/**
 * ready   → "press to start"          (blue)
 * waiting → random wait               (red)
 * go      → react now                 (green)
 * result  → shows the time, press to go on (blue)
 * tooSoon → pressed during the wait, press to try again (blue)
 * restart → too many early presses, press to start the run again (blue)
 */
type Phase = "ready" | "waiting" | "go" | "result" | "tooSoon" | "restart";

const PRACTICE_TRIALS = 2;

export function SnapDrill(props: DrillProps) {
  return (
    <DrillFrame drillId="snap" mode={props.mode} level={props.level}
      instructions={`The whole screen is used. When it turns red, wait. When it turns green, click, tap or press Space as fast as you can. After each try, press again to start the next one. If you press too soon, that try is repeated${props.mode === "standard" ? ` and ${EARLY_TAP_PENALTY_MS} ms is added to your time` : ""}. Reaction times depend on your device and its input lag.`}>
      <SnapRun {...props} />
    </DrillFrame>
  );
}

const LOOK: Record<Phase, string> = {
  // Neutral grey between tries; red and green keep their meaning (wait / go).
  ready: "bg-gray-50 text-gray-900",
  waiting: "bg-red-700 text-white",
  go: "bg-green-600 text-white",
  result: "bg-gray-50 text-gray-900",
  tooSoon: "bg-gray-50 text-gray-900",
  restart: "bg-gray-50 text-gray-900",
};

function SnapRun({ mode, level, onFinish }: DrillProps) {
  const lvl = levelForMode("snap", mode, level);
  const params = getLevelParams<SnapParams>("snap", lvl);
  const target = mode === "practice" ? PRACTICE_TRIALS : params.trials;
  /** The daily test counts early taps against the time; the baseline and checkpoints don't. */
  const penalty = mode === "standard" ? `, and ${EARLY_TAP_PENALTY_MS} ms is added to your time` : "";

  const [startedAtMs] = useState(() => Date.now());
  const [rng] = useState(() => createRng(Date.now()));
  const trials = useRef<(SnapTrial & { foreperiodMs: number; paintDelayMs: number | null; at: number })[]>([]);
  /** When green reached the screen (performance.now clock). Null until it is measured. */
  const goAt = useRef<number | null>(null);
  /** When the wait timer fired, to keep the delay until green was shown with each try. */
  const goTimerAt = useRef(0);
  const foreperiod = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finished = useRef(false);
  const [phase, setPhase] = useState<Phase>("ready");
  const [lastText, setLastText] = useState("");
  const [validCount, setValidCount] = useState(0);
  /** True when the last try ended the run: the next press finishes (or restarts) it. */
  const [runOver, setRunOver] = useState(false);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function startTry() {
    setPhase("waiting");
    foreperiod.current = randomForeperiod(rng, params.minWaitMs, params.maxWaitMs);
    goAt.current = null;
    timer.current = setTimeout(() => {
      goTimerAt.current = performance.now();
      setPhase("go");
    }, foreperiod.current);
  }

  // Time green from when it reaches the screen, not from when the timer fired: React still has to
  // draw it, and the browser has to paint it. A layout effect runs right after green is in the page.
  useLayoutEffect(() => {
    if (phase !== "go") return;
    return onShown((cb) => requestAnimationFrame(cb), (id) => cancelAnimationFrame(id), (t) => { goAt.current = t; });
  }, [phase]);

  function finish() {
    const s = scoreSnap(trials.current);
    const score = snapTestScore(trials.current, mode);
    if (score === null || s.medianRtMs === null || snapRunOutcome(trials.current, target, mode) === "restart") {
      // Not enough valid tries for a real reaction time: start over instead of saving.
      trials.current = [];
      setValidCount(0);
      setRunOver(false);
      setPhase("restart");
      return;
    }
    finished.current = true;
    const records: TrialRecord[] = trials.current.map((t, i) => ({
      index: i, level: lvl, correct: isValidTrial(t), rtMs: t.rtMs,
      data: { falseStart: t.falseStart, foreperiodMs: t.foreperiodMs, paintDelayMs: t.paintDelayMs }, at: t.at,
    }));
    onFinish(buildResult({
      drillId: "snap", mode, levelStart: lvl, levelEnd: lvl,
      score, accuracy: snapAccuracy(trials.current), medianRtMs: s.medianRtMs, endedEarly: false,
      trials: records, startedAtMs, endedAtMs: Date.now(),
    }));
  }

  function record(trial: SnapTrial) {
    const paintDelayMs = trial.falseStart || goAt.current === null ? null : Math.round(goAt.current - goTimerAt.current);
    trials.current.push({ ...trial, foreperiodMs: foreperiod.current, paintDelayMs, at: Date.now() - startedAtMs });
    setValidCount(trials.current.filter(isValidTrial).length);
    setRunOver(snapRunOutcome(trials.current, target, mode) !== "continue");
  }

  /** pressAt: the press event's own time (event.timeStamp), so a busy page does not add to the reaction time. */
  function onPress(pressAt: number) {
    if (finished.current) return;
    switch (phase) {
      case "waiting":
        if (timer.current) clearTimeout(timer.current);
        record({ rtMs: null, falseStart: true });
        setPhase("tooSoon");
        return;
      case "go": {
        const rt = reactionTimeMs(goAt.current, pressAt);
        const trial = { rtMs: rt, falseStart: false };
        record(trial);
        setLastText(isValidTrial(trial) ? `${rt} ms` : `Too fast to be a reaction (under 100 ms). This try is repeated${penalty}.`);
        setPhase("result");
        return;
      }
      default:
        // ready, result, tooSoon, restart: the press starts the next try (or ends the run).
        if (runOver) return finish();
        startTry();
    }
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.code !== "Space") return;
    e.preventDefault();
    if (e.repeat) return; // holding Space down must not start or answer tries
    onPress(e.timeStamp);
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goOn = runOver ? "Press Space, click or tap to see your result" : "Press Space, click or tap to keep going";
  const text: Record<Phase, { big: string; small: string }> = {
    ready: { big: "Reaction time", small: "When the red screen turns green, press as fast as you can. Press Space, click or tap to start." },
    waiting: { big: "Wait for green…", small: "" },
    go: { big: "Press!", small: "" },
    result: { big: lastText, small: goOn },
    tooSoon: { big: "Too soon!", small: runOver ? goOn : `This try is repeated${penalty}. Press Space, click or tap to try again.` },
    restart: { big: "Too many early presses", small: "There are not enough valid tries to give a reliable time. Press Space, click or tap to start again." },
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-live="polite"
      onPointerDown={(e) => { if (isPrimaryPress(e)) onPress(e.timeStamp); }}
      // The context menu would cover the screen in the middle of a try.
      onContextMenu={(e) => e.preventDefault()}
      className={`fixed inset-0 z-50 flex select-none flex-col items-center justify-center gap-4 p-6 text-center ${LOOK[phase]}`}
    >
      <p className="absolute top-5 text-[11px] font-medium uppercase tracking-[0.14em] opacity-70">{validCount} / {target}</p>
      <p className="text-5xl font-semibold tabular-nums tracking-tight">{text[phase].big}</p>
      {text[phase].small && <p className="max-w-md text-lg">{text[phase].small}</p>}
    </div>
  );
}
