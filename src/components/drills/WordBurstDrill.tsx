"use client";

import { useEffect, useRef, useState } from "react";
import { getLevelParams } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import {
  BASELINE_LETTER, autoSubmitDecision, createWordBurst, dailyLetter, idleDelayMs, loadWordData, pickLetter, submitWord, wordBurstScore,
  type WordBurstState, type WordData,
} from "@/lib/drills/word-burst/word-burst";
import { createRng } from "@/lib/random";
import { dayKey } from "@/lib/engine/today-fill";
import type { DrillProps, TrialRecord } from "@/lib/drills/types";
import { DrillFrame } from "@/components/drill/DrillFrame";
import { Loading } from "@/components/ui";

type WordBurstParams = { tier: 1 | 2 | 3 | 4; seconds: number };
const PRACTICE_SECONDS = 15;
const PRACTICE_LETTER = "S";

/** Picks the letter and loads its word list before the drill can start. */
export function WordBurstDrill(props: DrillProps) {
  const lvl = levelForMode("word-burst", props.mode, props.level);
  const params = getLevelParams<WordBurstParams>("word-burst", lvl);
  const seconds = props.mode === "practice" ? PRACTICE_SECONDS : params.seconds;
  const [letter] = useState(() =>
    props.mode === "practice" ? PRACTICE_LETTER
      : props.mode === "training" ? pickLetter(createRng(Date.now()), params.tier)
      // The baseline and checkpoints always use P; the daily test changes letter each day.
      : props.mode === "standard" ? dailyLetter(dayKey(new Date()))
      : BASELINE_LETTER,
  );
  const [words, setWords] = useState<WordData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadWordData(letter).then(setWords, (e: Error) => setError(e.message));
  }, [letter]);

  if (error) return <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>;
  if (!words) return <Loading />;
  return (
    <DrillFrame drillId="word-burst" mode={props.mode} level={props.level}
      instructions={`Type as many different English words starting with "${letter}" as you can in ${seconds} seconds. A word is sent by itself as soon as you finish typing it; Enter and Space do nothing. If no word can start with what you typed, the box turns red: delete back and carry on. Different forms of one word (walk, walks, walked) count as one word.`}>
      <WordBurstRun {...props} letter={letter} words={words} seconds={seconds} level={lvl} />
    </DrillFrame>
  );
}

/** The shake for a wrong word: transform only, so the browser animates it on the GPU at the screen's frame rate. */
const SHAKE: Keyframe[] = [0, -8, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` }));
const SHAKE_MS = 320;
/** How long the box stays red after a repeated word. */
const DUPLICATE_RED_MS = 450;

function WordBurstRun({ mode, level, onFinish, letter, words, seconds }: DrillProps & { letter: string; words: WordData; seconds: number }) {
  const [startedAtMs] = useState(() => Date.now());
  const state = useRef<WordBurstState>(createWordBurst(letter));
  const trials = useRef<TrialRecord[]>([]);
  const finished = useRef(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const redTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Gaps between keys (ms), to fit the wait before sending a word to the user's typing speed. */
  const keyGaps = useRef<number[]>([]);
  const lastKeyAt = useRef<number | null>(null);
  /** True while the input is a dead end, so a wrong word is counted and shaken once. */
  const inDeadEnd = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [last, setLast] = useState("");
  const [input, setInput] = useState("");
  const [deadEnd, setDeadEnd] = useState(false);
  const [duplicateRed, setDuplicateRed] = useState(false);
  const [left, setLeft] = useState(seconds);

  const isWord = (w: string) => words.set.has(w);
  const baseOf = (w: string) => words.forms.get(w) ?? w;

  useEffect(() => {
    const id = setInterval(() => {
      const remaining = seconds - (Date.now() - startedAtMs) / 1000;
      setLeft(Math.max(0, Math.ceil(remaining)));
      if (remaining <= 0 && !finished.current) {
        finished.current = true;
        clearInterval(id);
        if (idleTimer.current) clearTimeout(idleTimer.current);
        const { score, accuracy } = wordBurstScore(state.current);
        onFinish(buildResult({
          drillId: "word-burst", mode, levelStart: level, levelEnd: level, score, accuracy, medianRtMs: null,
          endedEarly: false, trials: trials.current, startedAtMs, endedAtMs: Date.now(),
        }));
      }
    }, 100);
    return () => {
      clearInterval(id);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (redTimer.current) clearTimeout(redTimer.current);
    };
  }, [seconds, mode, level, onFinish, startedAtMs]);

  function shake() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // red only, no movement
    box.current?.animate(SHAKE, { duration: SHAKE_MS, easing: "ease-out" });
  }

  /** Counts one word (accepted, repeated or wrong) and keeps it in the trial data. */
  function record(raw: string) {
    const { state: next, outcome, shown } = submitWord(state.current, raw, isWord, baseOf);
    if (outcome === null) return null;
    state.current = next;
    trials.current.push({
      index: trials.current.length, level, correct: outcome === "accepted", rtMs: null,
      data: { word: raw.trim(), counted: shown, outcome, letter }, at: Date.now() - startedAtMs,
    });
    return { outcome, shown };
  }

  /** Sends a finished word and clears the box. */
  function submit(raw: string) {
    if (finished.current) return;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    setInput("");
    setDeadEnd(false);
    inDeadEnd.current = false;
    const r = record(raw);
    if (!r) return;
    setAccepted(state.current.accepted);
    setLast(r.outcome === "duplicate" ? `${r.shown} — already used` : "");
    if (r.outcome === "duplicate") {
      shake();
      setDuplicateRed(true);
      if (redTimer.current) clearTimeout(redTimer.current);
      redTimer.current = setTimeout(() => setDuplicateRed(false), DUPLICATE_RED_MS);
    }
  }

  function onType(raw: string) {
    if (finished.current) return;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    const v = raw.replace(/\s+/g, ""); // Space does nothing (also on phones and when pasting)
    const now = performance.now();
    if (lastKeyAt.current !== null && v.length > input.length) keyGaps.current.push(now - lastKeyAt.current);
    lastKeyAt.current = now;
    setInput(v);

    const decision = autoSubmitDecision(v, words.sorted, baseOf);
    if (decision === "dead-end") {
      // No word starts with this: red and a shake, counted once as a miss. The text stays to fix it.
      if (!inDeadEnd.current) { record(v); shake(); }
      inDeadEnd.current = true;
      setDeadEnd(true);
      return;
    }
    inDeadEnd.current = false;
    setDeadEnd(false);
    if (decision === "now") submit(v);
    else if (decision === "wait") idleTimer.current = setTimeout(() => submit(v), idleDelayMs(keyGaps.current));
  }

  const red = deadEnd || duplicateRed;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
        <span>Letter <strong className="ml-1 text-3xl font-semibold normal-case tracking-tight text-gray-900">{letter.toUpperCase()}</strong></span>
        <span>{accepted.length} words · {left} s</span>
      </div>
      <div ref={box}>
        <input
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          // iOS Safari autocorrects by default and could swap a typed word for another one.
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          aria-label="Word"
          aria-invalid={red}
          value={input}
          // Enter and Space do nothing: words are sent by themselves.
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") e.preventDefault(); }}
          onChange={(e) => onType(e.target.value)}
          className={`w-full rounded-md border px-3 py-2.5 text-2xl outline-none transition-colors duration-150 ${
            red ? "border-red-500 bg-red-50 text-red-800" : "border-gray-200 bg-white text-gray-900 focus:border-gray-500"}`}
        />
      </div>
      <p aria-live="polite" className="min-h-6">{last}</p>
      <p className="text-sm leading-relaxed text-gray-500">{accepted.join(", ")}</p>
    </div>
  );
}
