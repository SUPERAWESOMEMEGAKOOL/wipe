"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const arrowClass =
  "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gray-200 bg-white text-xl shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400 disabled:cursor-default disabled:opacity-25 md:h-13 md:w-13";
const readyClass = "border-gray-900 bg-gray-900 text-white motion-safe:animate-[nudge_1.2s_ease-in-out_infinite]";

/**
 * One tip at a time, with ← → arrows (also the arrow keys, Enter once a tip is done, or a swipe).
 * Moving on unlocks only when the tip's task is done (renderStep's markDone); going back is always open,
 * and tips already done stay unlocked.
 */
export function TipSlider({ count, renderStep, end }: {
  count: number;
  renderStep: (index: number, markDone: () => void) => ReactNode;
  /** Shown under the last tip once it is done (e.g. a link to the standard test). */
  end?: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState<ReadonlySet<number>>(new Set());
  const canNext = index < count - 1 && finished.has(index);

  const go = (d: number) => {
    setIndex((i) => {
      const n = i + d;
      if (n < 0 || n >= count) return i;
      if (d > 0 && !finished.has(i)) return i;
      return n;
    });
  };
  const goRef = useRef(go);
  useEffect(() => { goRef.current = go; });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // While typing an answer, the arrow keys move the cursor in the box, not between tips.
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight" || e.key === "Enter") goRef.current(1);
      else if (e.key === "ArrowLeft") goRef.current(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const touchX = useRef<number | null>(null);
  const markDone = (i: number) => () => setFinished((s) => (s.has(i) ? s : new Set(s).add(i)));

  const prev = (
    <button type="button" aria-label="Previous tip" className={arrowClass} disabled={index === 0} onClick={() => go(-1)}>←</button>
  );
  const next = (
    <button type="button" aria-label="Next tip" className={`${arrowClass} ${canNext ? readyClass : ""}`} disabled={!canNext} onClick={() => go(1)}>→</button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="hidden md:block">{prev}</div>
        <section
          aria-roledescription="slide"
          aria-label={`Tip ${index + 1} of ${count}`}
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}
          className="flex min-h-[32rem] min-w-0 flex-1 flex-col items-center justify-center rounded-lg border border-gray-200 bg-white px-3 py-6 text-center shadow-sm sm:px-6"
        >
          {/* A fresh element per tip, so its task starts over and the fade-in plays. */}
          <div key={index} className="flex w-full flex-col items-center motion-safe:animate-[tip-in_.2s_ease-out]">
            {renderStep(index, markDone(index))}
            {index === count - 1 && finished.has(index) && end}
          </div>
        </section>
        <div className="hidden md:block">{next}</div>
      </div>
      <div className="flex items-center justify-between gap-4 md:justify-center">
        <div className="md:hidden">{prev}</div>
        <div className="flex items-center gap-2" aria-hidden>
          {Array.from({ length: count }, (_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-[width,background] ${i === index ? "w-5 bg-gray-900" : finished.has(i) ? "w-2 bg-gray-500" : "w-2 bg-gray-300"}`}
            />
          ))}
        </div>
        <div className="md:hidden">{next}</div>
      </div>
    </div>
  );
}
