"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fingerById, fingerOf } from "@/lib/training/keyboard";
import { nextKey, press, startTask } from "@/lib/training/guided-typing";
import type { TypingStep } from "@/lib/training/typing-guide";
import { FingerChips, Keyboard } from "./Keyboard";
import { PostureFigure } from "./PostureFigure";

const show = (ch: string) => (ch === " " ? " " : ch);

/**
 * One step of the typing guide: the text to type, the keyboard with the next key lit, and the finger names.
 * Typed on a real keyboard, or by tapping the drawn keys. Calls onDone once, when the last round is typed.
 */
export function GuidedTypingTask({ step, onDone }: { step: TypingStep; onDone: () => void }) {
  const [task, setTask] = useState(() => startTask(step.rounds, { mustFix: step.mustFix }));
  const [pressed, setPressed] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const pressTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; });

  const type = useCallback((key: string) => {
    if (key !== "Backspace") {
      setPressed(key);
      clearTimeout(pressTimer.current);
      pressTimer.current = setTimeout(() => setPressed(null), 140);
    }
    setTask((s) => {
      const n = press(s, key);
      if (n.misses > s.misses && !n.wrong.length) setShake((x) => x + 1);
      return n;
    });
  }, []);

  useEffect(() => { if (task.done) doneRef.current(); }, [task.done]);
  useEffect(() => () => clearTimeout(pressTimer.current), []);

  // Typing on a real keyboard. Arrows and Enter belong to the guide (moving between tips).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key === "Backspace" ? "Backspace" : e.key.length === 1 ? e.key.toLowerCase() : null;
      if (!k) return;
      e.preventDefault();
      type(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [type]);

  const text = task.rounds[task.round];
  const next = nextKey(task);
  const finger = next !== null ? fingerOf(next) ?? null : null;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {step.figure === "posture" && <PostureFigure />}
      <p className="h-4 text-xs text-gray-500">{task.rounds.length > 1 ? `Round ${task.round + 1} of ${task.rounds.length}` : ""}</p>
      <p
        key={shake}
        aria-live="polite"
        className={`min-h-11 font-mono text-[clamp(20px,5vw,30px)] tracking-[0.06em] ${shake ? "motion-safe:animate-[shake_.25s]" : ""}`}
      >
        {[...text].map((ch, i) => {
          if (i < task.index) return <span key={i} className="text-gray-900">{show(ch)}</span>;
          if (i === task.index) {
            return (
              <span key={i}>
                {task.wrong.map((w, j) => <span key={j} className="rounded-sm bg-[#D55E00] text-white">{show(w)}</span>)}
                <span className="border-b-[3px] text-gray-900" style={{ borderColor: finger ? fingerById(finger).colour : "#111827" }}>{show(ch)}</span>
              </span>
            );
          }
          return <span key={i} className="text-gray-300">{show(ch)}</span>;
        })}
      </p>
      <Keyboard target={step.hideKeyboard ? null : next} pressed={pressed} hidden={step.hideKeyboard} onKey={type} />
      {!step.noFingers && <FingerChips active={finger} />}
      <p className="h-5 font-semibold text-[#009E73]">{task.done ? "✓ Done" : ""}</p>
    </div>
  );
}
