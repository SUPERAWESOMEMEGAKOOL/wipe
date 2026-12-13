"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getLevelParams } from "@/lib/drills/registry";
import { buildResult, levelForMode } from "@/lib/drills/mode";
import {
  MAX_EXTRA, charStates, keystrokes, loadTypingWords, pickWords, typingStats, type TypedWord, type TypingParams,
} from "@/lib/drills/typing/typing";
import { createRng } from "@/lib/random";
import type { DrillProps, TrialRecord } from "@/lib/drills/types";
import { DrillFrame } from "@/components/drill/DrillFrame";
import { ErrorText, Muted } from "@/components/ui";

const PRACTICE_SECONDS = 15;
/** Words made at the start; more are added as you get near the end. */
const BATCH = 120;

export function TypingDrill(props: DrillProps) {
  const lvl = levelForMode("typing", props.mode, props.level);
  const p = getLevelParams<TypingParams>("typing", lvl);
  const seconds = props.mode === "practice" ? PRACTICE_SECONDS : p.seconds;
  const which = `the ${p.pool.toLocaleString("en")} most common English words`;
  return (
    <DrillFrame drillId="typing" mode={props.mode} level={props.level}
      instructions={`Type the words as fast and as accurately as you can for ${seconds} seconds. Press Space after each word. The clock starts with your first key. The words are from ${which}.`}>
      <TypingLoader {...props} />
    </DrillFrame>
  );
}

function TypingLoader(props: DrillProps) {
  const [words, setWords] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    loadTypingWords().then(setWords, (e: Error) => setError(e.message));
  }, []);
  if (error) return <ErrorText>{error}</ErrorText>;
  if (!words) return <Muted>Loading words…</Muted>;
  return <TypingRun {...props} list={words} />;
}

function TypingRun({ mode, level, onFinish, list }: DrillProps & { list: string[] }) {
  const lvl = levelForMode("typing", mode, level);
  const params = getLevelParams<TypingParams>("typing", lvl);
  const seconds = mode === "practice" ? PRACTICE_SECONDS : params.seconds;

  const [rng] = useState(() => createRng(Date.now()));
  const [words, setWords] = useState(() => pickWords(rng, list, params.pool, BATCH));
  const [done, setDone] = useState<TypedWord[]>([]);
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [left, setLeft] = useState(seconds);
  const [focused, setFocused] = useState(true);

  const keys = useRef({ total: 0, correct: 0 });
  const trials = useRef<TrialRecord[]>([]);
  const wordStartedAt = useRef(0);
  const finished = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const index = done.length;

  // Keep the latest values for the timer without restarting it.
  const latest = useRef({ done, typed, words });
  useLayoutEffect(() => { latest.current = { done, typed, words }; });

  // The clock: starts with the first key, ends the run at exactly `seconds`.
  useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => {
      const elapsed = performance.now() - startedAt;
      setLeft(Math.max(0, Math.ceil(seconds - elapsed / 1000)));
      if (elapsed >= seconds * 1000 && !finished.current) {
        finished.current = true;
        clearInterval(id);
        const { done: d, typed: t, words: w } = latest.current;
        const stats = typingStats(d, { target: w[d.length], typed: t }, keys.current, seconds * 1000);
        const endedAtMs = Date.now();
        onFinish(buildResult({
          drillId: "typing", mode, levelStart: lvl, levelEnd: lvl,
          score: Math.round(stats.wpm), accuracy: stats.accuracy, medianRtMs: null, endedEarly: false,
          // The last trial carries the totals (raw speed included) for tuning later.
          trials: [...trials.current, {
            index: trials.current.length, level: lvl, correct: null, rtMs: null, at: seconds * 1000,
            data: { summary: true, wpm: stats.wpm, raw: stats.raw, keystrokes: keys.current, inProgress: { target: w[d.length], typed: t } },
          }],
          startedAtMs: endedAtMs - seconds * 1000, endedAtMs,
        }));
      }
    }, 100);
    return () => clearInterval(id);
  }, [startedAt, seconds, mode, lvl, onFinish]);

  // Scroll so the current word sits on the first or second of the three visible lines, and move the caret.
  useLayoutEffect(() => {
    const wrap = inner.current, c = caret.current;
    if (!wrap || !c) return;
    const word = wrap.querySelector<HTMLElement>(`[data-w="${index}"]`);
    if (!word) return;
    const line = word.offsetHeight;
    const shift = Math.max(0, word.offsetTop - line);
    wrap.style.transform = `translateY(${-shift}px)`;
    // Letters are measured from the text box (the nearest positioned parent), like the word.
    const letters = word.querySelectorAll<HTMLElement>("[data-c]");
    const at = letters[typed.length];
    const last = letters[letters.length - 1];
    const x = at ? at.offsetLeft : last ? last.offsetLeft + last.offsetWidth : word.offsetLeft;
    c.style.transform = `translate(${x}px, ${word.offsetTop}px)`;
    c.style.height = `${line}px`;
  }, [index, typed, words]);

  function onChange(value: string) {
    if (finished.current) return;
    const now = performance.now();
    if (startedAt === null) { setStartedAt(now); wordStartedAt.current = now; }
    const target = words[index];
    const space = value.indexOf(" ");
    if (space === -1) {
      const next = value.slice(0, target.length + MAX_EXTRA);
      const k = keystrokes(typed, next, target);
      keys.current.total += k.total;
      keys.current.correct += k.correct;
      setTyped(next);
      return;
    }
    const word = value.slice(0, space);
    if (word === "") { setTyped(""); return; } // Space at the start of a word does nothing.
    const k = keystrokes(typed, word, target);
    const right = word === target;
    keys.current.total += k.total + 1; // + the space
    keys.current.correct += k.correct + (right ? 1 : 0);
    trials.current.push({
      index: trials.current.length, level: lvl, correct: right, rtMs: Math.round(now - wordStartedAt.current),
      data: { target, typed: word }, at: Math.round(now - (startedAt ?? now)),
    });
    wordStartedAt.current = now;
    // Keep enough words ahead.
    if (index + 1 > words.length - 40) setWords((w) => [...w, ...pickWords(rng, list, params.pool, BATCH)]);
    setDone((d) => [...d, { target, typed: word }]);
    setTyped(value.slice(space + 1).replace(/ /g, ""));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
        <span>{startedAt === null ? "Start typing" : `${done.filter((w) => w.typed === w.target).length} words`}</span>
        <span className="text-2xl font-semibold normal-case tabular-nums tracking-tight text-gray-900">{left}</span>
      </div>

      <div
        ref={box}
        onClick={() => input.current?.focus()}
        className="relative h-[7.5rem] cursor-text overflow-hidden rounded-md border border-gray-200 bg-white px-4 py-2 shadow-sm md:h-[8.25rem]"
      >
        {/* The real input: invisible, on top of the words, so phones open their keyboard here. */}
        <input
          ref={input}
          autoFocus
          aria-label="Type the words shown"
          value={typed}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
          // Enter and Tab do nothing here.
          onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
          className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
          style={{ fontSize: 16 }}
        />
        <div
          ref={inner}
          aria-hidden
          className={`relative flex flex-wrap gap-x-[0.6em] font-mono text-xl leading-[2.25rem] transition-transform duration-150 ease-out md:text-2xl md:leading-[2.5rem] ${focused ? "" : "blur-[3px]"}`}
        >
          <span
            ref={caret}
            className={`pointer-events-none absolute left-0 top-0 w-[2px] rounded bg-gray-900 transition-transform duration-75 ease-out ${startedAt === null ? "animate-pulse" : ""}`}
          />
          {words.slice(0, index + 60).map((w, i) => {
            const t = i < index ? done[i].typed : i === index ? typed : "";
            const skipped = i < index && done[i].typed !== w;
            return (
              <span key={i} data-w={i} className={`whitespace-pre ${skipped ? "underline decoration-red-400 decoration-2 underline-offset-[6px]" : ""}`}>
                {charStates(w, t).map((c, j) => (
                  <span key={j} data-c className={
                    c.state === "pending" ? "text-gray-300" : c.state === "correct" ? "text-gray-900" : c.state === "wrong" ? "text-red-600" : "text-red-800"
                  }>{c.ch}</span>
                ))}
              </span>
            );
          })}
        </div>
        {!focused && (
          <p className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center text-sm text-gray-500">
            Click here to keep typing
          </p>
        )}
      </div>
      <Muted>Space moves to the next word. Backspace fixes the word you are on.</Muted>
    </div>
  );
}
