"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getLevelParams } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import { isValidTrial, randomForeperiod, scoreSnap, snapRunOutcome, type SnapTrial } from "@/lib/drills/snap/snap";
import { createRng } from "@/lib/random";
import type { DrillProps, TrialRecord } from "@/lib/drills/types";
import { DrillFrame } from "@/components/drill/DrillFrame";

type SnapParams = { minWaitMs: number; maxWaitMs: number; trials: number };
type Phase = "waiting" | "go" | "feedback";

const PRACTICE_TRIALS = 2;
const FEEDBACK_MS = 900;

export function SnapDrill(props: DrillProps) {
  return (
    <DrillFrame drillId="snap" mode={props.mode} level={props.level}
      instructions="Wait until the box turns green, then tap it (or press Space) as fast as you can. If you tap too soon, that try is repeated. Reaction times depend on your device and its input lag.">
      <SnapRun {...props} />
    </DrillFrame>
  );
}

function SnapRun({ mode, level, onFinish }: DrillProps) {
  const lvl = levelForMode("snap", mode, level);
  const params = getLevelParams<SnapParams>("snap", lvl);
  const target = mode === "practice" ? PRACTICE_TRIALS : params.trials;

  const [startedAtMs] = useState(() => Date.now());
  const [rng] = useState(() => createRng(Date.now()));
  const trials = useRef<(SnapTrial & { foreperiodMs: number; at: number })[]>([]);
  const goAt = useRef(0);
  const foreperiod = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [phase, setPhase] = useState<Phase>("waiting");
  const [message, setMessage] = useState("Wait for green…");
  const [done, setDone] = useState(0);
  const startTrialRef = useRef<() => void>(() => {});

  const finish = useCallback(() => {
    const s = scoreSnap(trials.current);
    if (s.medianRtMs === null || snapRunOutcome(trials.current, target, mode) === "restart") {
      // Not enough valid tries for a real reaction time: start over instead of saving.
      trials.current = [];
      setDone(0);
      setPhase("feedback");
      setMessage("Too many early taps to give a reliable time. Starting again — wait for green.");
      timer.current = setTimeout(() => startTrialRef.current(), FEEDBACK_MS * 2);
      return;
    }
    const records: TrialRecord[] = trials.current.map((t, i) => ({
      index: i, level: lvl, correct: isValidTrial(t), rtMs: t.rtMs,
      data: { falseStart: t.falseStart, foreperiodMs: t.foreperiodMs }, at: t.at,
    }));
    onFinish(buildResult({
      drillId: "snap", mode, levelStart: lvl, levelEnd: lvl,
      score: s.medianRtMs ?? 0, accuracy: null, medianRtMs: s.medianRtMs, endedEarly: false,
      trials: records, startedAtMs: startedAtMs, endedAtMs: Date.now(),
    }));
  }, [lvl, mode, onFinish, startedAtMs, target]);

  /** Waits a random time, then turns the box green. */
  const scheduleGo = useCallback(() => {
    foreperiod.current = randomForeperiod(rng, params.minWaitMs, params.maxWaitMs);
    timer.current = setTimeout(() => {
      goAt.current = performance.now();
      setPhase("go");
    }, foreperiod.current);
  }, [params.minWaitMs, params.maxWaitMs, rng]);

  const startTrial = useCallback(() => {
    setPhase("waiting");
    setMessage("Wait for green…");
    scheduleGo();
  }, [scheduleGo]);

  useEffect(() => {
    startTrialRef.current = startTrial;
  }, [startTrial]);

  useEffect(() => {
    scheduleGo();
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [scheduleGo]);

  const onTap = useCallback(() => {
    const at = Date.now() - startedAtMs;
    if (phase === "feedback") return;
    let trial: SnapTrial;
    if (phase === "waiting") {
      if (timer.current) clearTimeout(timer.current);
      trial = { rtMs: null, falseStart: true };
      setMessage("Too soon — wait for green. This try will be repeated.");
    } else {
      const rt = Math.round(performance.now() - goAt.current);
      trial = { rtMs: rt, falseStart: false };
      setMessage(isValidTrial(trial) ? `${rt} ms` : "That was a guess (under 100 ms). This try will be repeated.");
    }
    trials.current.push({ ...trial, foreperiodMs: foreperiod.current, at });
    const valid = trials.current.filter(isValidTrial).length;
    setDone(valid);
    setPhase("feedback");
    // Stop after enough valid tries, or at the try cap (finish() restarts if too few were valid).
    const finished = snapRunOutcome(trials.current, target, mode) !== "continue";
    timer.current = setTimeout(() => (finished ? finish() : startTrial()), FEEDBACK_MS);
  }, [phase, target, mode, finish, startTrial, startedAtMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") { e.preventDefault(); onTap(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onTap]);

  const look = phase === "go" ? "bg-green-600 text-white" : phase === "waiting" ? "bg-gray-300" : "bg-white border border-gray-400";
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-gray-600">{done} / {target}</p>
      <button
        type="button"
        onPointerDown={onTap}
        className={`flex h-72 w-full select-none items-center justify-center rounded text-2xl ${look}`}
      >
        {phase === "go" ? "Tap!" : message}
      </button>
    </div>
  );
}
