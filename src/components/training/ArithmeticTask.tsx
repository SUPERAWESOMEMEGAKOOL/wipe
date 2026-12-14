"use client";

import { useEffect, useRef, useState } from "react";
import type { ArithTip } from "@/lib/training/arithmetic-guide";
import { isCorrect, nextRound, solveStep, startSteps } from "@/lib/training/step-task";
import { ArithmeticVisual, factKey, PART_COLOUR } from "./ArithmeticVisual";

/** After a correct answer, a short beat (the box turns green) before the next step slides in. */
const STEP_BEAT_MS = 220;
/** A finished problem stays on screen this long, then fades out while the next one fades in. */
const HOLD_MS = 650;
const FADE_MS = 260;

/**
 * One arithmetic tip: its problems worked out step by step. Only the steps answered so far and the current
 * one show; a correct answer moves on by itself (no Enter). Calls onDone once every problem is worked out.
 */
export function ArithmeticTask({ tip, onDone }: { tip: ArithTip; onDone: () => void }) {
  const [pos, setPos] = useState(startSteps);
  const [typed, setTyped] = useState("");
  const [got, setGot] = useState(false);
  const [fading, setFading] = useState(false);
  const [factsDone, setFactsDone] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const round = tip.rounds[pos.round];
  const current = pos.roundDone ? null : round.steps[pos.step];

  useEffect(() => { if (pos.done) doneRef.current(); }, [pos.done]);
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, [pos.round, pos.step]);

  function onType(value: string) {
    if (!current || got) return;
    const digits = value.replace(/\D/g, "").slice(0, 4);
    setTyped(digits);
    if (!isCorrect(digits, current.a)) return;
    setGot(true);
    later(() => {
      const next = solveStep(tip, pos);
      setGot(false);
      setTyped("");
      setPos(next);
      if (next.roundDone) {
        setFactsDone((s) => new Set(s).add(factKey(...round.nums)));
        if (!next.done) {
          later(() => setFading(true), HOLD_MS);
          later(() => { setPos(nextRound(tip, next)); setFading(false); }, HOLD_MS + FADE_MS);
        }
      }
    }, STEP_BEAT_MS);
  }

  return (
    <div className="flex w-full flex-col items-center">
      <div className={`flex w-full flex-col items-center motion-safe:transition-[opacity,transform] motion-safe:duration-[260ms] ${fading ? "translate-y-1.5 opacity-0" : ""}`}>
        <p className="h-4 text-xs text-gray-500">{tip.rounds.length > 1 ? `Problem ${pos.round + 1} of ${tip.rounds.length}` : ""}</p>
        <p className="mb-2 mt-1 text-[clamp(28px,7vw,40px)] font-semibold tabular-nums tracking-tight">
          {round.show}{pos.roundDone && <span style={{ color: PART_COLOUR.green }}> = {round.result}</span>}
        </p>
        <div key={`${pos.round}-${pos.step}`} className="mb-2 w-full max-w-[640px] motion-safe:animate-[settle_.35s_ease-out] [&_svg]:h-auto [&_svg]:w-full [&_svg]:overflow-visible">
          <ArithmeticVisual visual={tip.visual} round={round} solved={pos.step} factsDone={factsDone} />
        </div>
        <div className="flex min-h-32 flex-col items-center gap-2 text-[clamp(20px,5vw,24px)] tabular-nums">
          {round.steps.slice(0, pos.step).map((s) => (
            <p key={s.q} className="flex items-center gap-2.5">
              <span>{s.q}</span>
              <span className="min-w-[2.6em] text-left font-semibold" style={{ color: PART_COLOUR[s.part] }}>{s.a}</span>
            </p>
          ))}
          {current && (
            <p key={current.q} className={`flex items-center gap-2.5 ${pos.step > 0 ? "motion-safe:animate-[reveal_.38s_cubic-bezier(.2,.7,.2,1)]" : ""}`}>
              <label htmlFor="arith-answer">{current.q}</label>
              <input
                id="arith-answer" ref={input} value={typed} onChange={(e) => onType(e.target.value)}
                inputMode="numeric" autoComplete="off" readOnly={got}
                className={`w-[3.4em] rounded-t border-b-[3px] px-2 py-0.5 font-semibold outline-none transition-colors ${got ? "border-[#009E73] bg-emerald-50 text-[#009E73]" : "border-gray-900 bg-gray-50"}`}
              />
            </p>
          )}
        </div>
      </div>
      <p className="mt-2.5 h-6 font-semibold" style={{ color: PART_COLOUR.green }}>{pos.done ? "✓ Done" : ""}</p>
    </div>
  );
}
