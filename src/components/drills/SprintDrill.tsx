"use client";

import { useEffect, useRef, useState } from "react";
import { getLevelParams } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import { generateProblem, isAnswerComplete, isWrongEntry, sprintAccuracy, type Problem, type SprintParams } from "@/lib/drills/sprint/sprint";
import { createRng } from "@/lib/random";
import type { DrillProps, TrialRecord } from "@/lib/drills/types";
import { inputClass } from "@/components/ui";
import { DrillFrame } from "@/components/drill/DrillFrame";

const PRACTICE_SECONDS = 15;

export function SprintDrill(props: DrillProps) {
  const lvl = levelForMode("sprint", props.mode, props.level);
  const p = getLevelParams<SprintParams>("sprint", lvl);
  const seconds = props.mode === "practice" ? PRACTICE_SECONDS : p.seconds;
  return (
    <DrillFrame drillId="sprint" mode={props.mode} level={props.level}
      instructions={`Solve as many problems as you can in ${seconds} seconds. Type the answer — when it is right, the next problem appears. No Enter key needed.`}>
      <SprintRun {...props} />
    </DrillFrame>
  );
}

function SprintRun({ mode, level, onFinish }: DrillProps) {
  const lvl = levelForMode("sprint", mode, level);
  const params = getLevelParams<SprintParams>("sprint", lvl);
  const seconds = mode === "practice" ? PRACTICE_SECONDS : params.seconds;

  const [startedAtMs] = useState(() => Date.now());
  const [rng] = useState(() => createRng(Date.now()));
  const problemShownAt = useRef(0);
  const trials = useRef<TrialRecord[]>([]);
  const finished = useRef(false);
  /** True while the input is a wrong full-length answer, so each wrong answer is counted once. */
  const showingWrong = useRef(false);
  const [problem, setProblem] = useState<Problem>(() => generateProblem(rng, params));
  const [score, setScore] = useState(0);
  const [input, setInput] = useState("");
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const id = setInterval(() => {
      const remaining = seconds - (Date.now() - startedAtMs) / 1000;
      setLeft(Math.max(0, Math.ceil(remaining)));
      if (remaining <= 0 && !finished.current) {
        finished.current = true;
        clearInterval(id);
        const correct = trials.current.filter((t) => t.correct).length;
        onFinish(buildResult({
          drillId: "sprint", mode, levelStart: lvl, levelEnd: lvl,
          score: correct, accuracy: sprintAccuracy(correct, trials.current.length - correct), medianRtMs: null, endedEarly: false,
          trials: trials.current, startedAtMs: startedAtMs, endedAtMs: Date.now(),
        }));
      }
    }, 100);
    return () => clearInterval(id);
  }, [seconds, mode, lvl, onFinish, startedAtMs]);

  function onChange(value: string) {
    if (finished.current) return;
    if (isAnswerComplete(value, problem.answer)) {
      const now = Date.now();
      trials.current.push({
        index: trials.current.length, level: lvl, correct: true, rtMs: now - (problemShownAt.current || startedAtMs),
        data: { text: problem.text, answer: problem.answer }, at: now - startedAtMs,
      });
      problemShownAt.current = now;
      showingWrong.current = false;
      setScore(trials.current.filter((t) => t.correct).length);
      setProblem(generateProblem(rng, params));
      setInput("");
    } else {
      // A wrong answer is not announced (no feedback), but it counts against accuracy.
      const wrong = isWrongEntry(value, problem.answer);
      if (wrong && !showingWrong.current) {
        const now = Date.now();
        trials.current.push({
          index: trials.current.length, level: lvl, correct: false, rtMs: now - (problemShownAt.current || startedAtMs),
          data: { text: problem.text, answer: problem.answer, typed: value.trim() }, at: now - startedAtMs,
        });
      }
      showingWrong.current = wrong;
      setInput(value);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
        <span>Score: {score}</span>
        <span>{left} s</span>
      </div>
      <p className="text-5xl font-semibold tabular-nums tracking-tight" aria-live="polite">{problem.text} =</p>
      <input
        autoFocus
        inputMode="numeric"
        autoComplete="off"
        aria-label="Answer"
        value={input}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} text-3xl tabular-nums`}
      />
    </div>
  );
}
