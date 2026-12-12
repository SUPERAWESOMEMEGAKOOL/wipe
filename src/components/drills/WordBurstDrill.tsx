"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { getLevelParams } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import {
  BASELINE_LETTER, createWordBurst, loadWordSet, pickLetter, submitWord, wordBurstScore, type SubmitOutcome, type WordBurstState,
} from "@/lib/drills/word-burst/word-burst";
import { createRng } from "@/lib/random";
import type { DrillProps, TrialRecord } from "@/lib/drills/types";
import { DrillFrame } from "@/components/drill/DrillFrame";
import { Loading } from "@/components/ui";

type WordBurstParams = { tier: 1 | 2 | 3 | 4; seconds: number };
const PRACTICE_SECONDS = 15;
const PRACTICE_LETTER = "S";

const OUTCOME_TEXT: Record<SubmitOutcome, string> = {
  accepted: "✓ Counted",
  duplicate: "Already used",
  "wrong-letter": "Wrong first letter",
  "too-short": "Too short",
  "not-a-word": "Not in the word list",
};

/** Picks the letter and loads its word list before the drill can start. */
export function WordBurstDrill(props: DrillProps) {
  const lvl = levelForMode("word-burst", props.mode, props.level);
  const params = getLevelParams<WordBurstParams>("word-burst", lvl);
  const seconds = props.mode === "practice" ? PRACTICE_SECONDS : params.seconds;
  const [letter] = useState(() =>
    props.mode === "practice" ? PRACTICE_LETTER
      : props.mode === "training" ? pickLetter(createRng(Date.now()), params.tier)
      : BASELINE_LETTER,
  );
  const [words, setWords] = useState<Set<string> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadWordSet(letter).then(setWords, (e: Error) => setError(e.message));
  }, [letter]);

  if (error) return <p role="alert" className="text-red-700">{error}</p>;
  if (!words) return <Loading />;
  return (
    <DrillFrame drillId="word-burst" mode={props.mode} level={props.level}
      instructions={`Type as many different English words starting with "${letter}" as you can in ${seconds} seconds. Press Enter or Space after each word.`}>
      <WordBurstRun {...props} letter={letter} words={words} seconds={seconds} level={lvl} />
    </DrillFrame>
  );
}

function WordBurstRun({ mode, level, onFinish, letter, words, seconds }: DrillProps & { letter: string; words: Set<string>; seconds: number }) {
  const [startedAtMs] = useState(() => Date.now());
  const state = useRef<WordBurstState>(createWordBurst(letter));
  const trials = useRef<TrialRecord[]>([]);
  const finished = useRef(false);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [last, setLast] = useState("");
  const [input, setInput] = useState("");
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const id = setInterval(() => {
      const remaining = seconds - (Date.now() - startedAtMs) / 1000;
      setLeft(Math.max(0, Math.ceil(remaining)));
      if (remaining <= 0 && !finished.current) {
        finished.current = true;
        clearInterval(id);
        const { score, accuracy } = wordBurstScore(state.current);
        onFinish(buildResult({
          drillId: "word-burst", mode, levelStart: level, levelEnd: level, score, accuracy, medianRtMs: null,
          endedEarly: false, trials: trials.current, startedAtMs, endedAtMs: Date.now(),
        }));
      }
    }, 100);
    return () => clearInterval(id);
  }, [seconds, mode, level, onFinish, startedAtMs]);

  function submit(raw: string) {
    if (finished.current) return;
    const { state: next, outcome } = submitWord(state.current, raw, (w) => words.has(w));
    setInput("");
    if (outcome === null) return;
    state.current = next;
    trials.current.push({
      index: trials.current.length, level, correct: outcome === "accepted", rtMs: null,
      data: { word: raw.trim(), outcome, letter }, at: Date.now() - startedAtMs,
    });
    setAccepted(next.accepted);
    setLast(`${raw.trim()}: ${OUTCOME_TEXT[outcome]}`);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submit(input);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between text-sm text-gray-600">
        <span>Letter: <strong className="text-2xl text-black">{letter.toUpperCase()}</strong></span>
        <span>{accepted.length} words · {left} s</span>
      </div>
      <form onSubmit={onSubmit}>
        <input
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Word"
          value={input}
          onChange={(e) => {
            const v = e.target.value;
            if (v.endsWith(" ")) submit(v);
            else setInput(v);
          }}
          className="w-full rounded border border-gray-400 px-3 py-2 text-2xl"
        />
      </form>
      <p aria-live="polite" className="min-h-6">{last}</p>
      <p className="text-sm text-gray-600">{accepted.join(", ")}</p>
    </div>
  );
}
