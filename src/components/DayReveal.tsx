"use client";

import { useEffect, useRef } from "react";
import { DRILLS, SKILL_LABEL } from "@/lib/drills/registry";
import type { dayScore } from "@/lib/engine/daily-score";
import { Button, ErrorText } from "@/components/ui";

const fmt = (n: number) => n.toLocaleString("en-US");

/**
 * Today's score, over the whole screen (the page behind is greyed out). From the third skill of the day:
 * the best three skills added up, out of 3,000. Keep it ("Use this score") or play more skills; after the
 * sixth skill it is final.
 */
export function DayReveal({ score, previousTotal, final, onUse, onMore, busy, error }: {
  score: ReturnType<typeof dayScore>;
  /** The score before this test, or null when this is the first time it shows today. */
  previousTotal: number | null;
  final: boolean;
  onUse: () => void;
  onMore: () => void;
  busy: boolean;
  error: string;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const close = final ? onUse : onMore;
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; });
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const change = previousTotal === null ? null : score.total - previousTotal;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-gray-900/60 p-5 motion-safe:animate-[recap-backdrop-in_.25s_ease-out]">
      <div
        role="dialog" aria-modal="true" aria-labelledby="day-score-title"
        className="flex w-full max-w-md flex-col items-center gap-5 rounded-xl bg-white px-6 py-8 text-center shadow-xl motion-safe:animate-[reveal-pop_.35s_cubic-bezier(.2,.7,.2,1)]"
      >
        <p id="day-score-title" className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
          {final ? "Final score" : "Today's score"}
        </p>
        <div>
          <p className="text-7xl font-semibold tabular-nums tracking-tight">{fmt(score.total)}</p>
          <p className="mt-1 text-gray-500">/ 3,000</p>
        </div>
        {change !== null && (
          <p className="text-sm font-semibold text-gray-700" aria-live="polite">
            {change > 0 ? <span className="text-[#009E73]">+{fmt(change)} since your last score</span> : "Same score: your best three didn't change"}
          </p>
        )}
        <ul className="flex w-full flex-col gap-2">
          {score.counted.map((c) => (
            <li key={c.drillId} className="flex items-center gap-3 text-left">
              <span className="w-24 shrink-0 text-sm">{SKILL_LABEL[DRILLS[c.drillId].skill]}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                <span className="block h-full rounded-full bg-[#0072B2]" style={{ width: `${c.points / 10}%` }} />
              </span>
              <span className="w-12 text-right text-sm font-semibold tabular-nums">{fmt(c.points)}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-gray-500">Your best three skills today, each out of 1,000.</p>
        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap justify-center gap-3">
          <Button ref={first} disabled={busy} onClick={onUse}>{busy ? "Saving…" : final ? "Done" : "Use this score"}</Button>
          {!final && <Button variant="secondary" disabled={busy} onClick={onMore}>Play more skills</Button>}
        </div>
      </div>
    </div>
  );
}
