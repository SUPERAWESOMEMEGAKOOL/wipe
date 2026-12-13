"use client";

import { useState } from "react";
import { DRILLS } from "@/lib/drills/registry";
import type { DrillResult } from "@/lib/drills/types";
import type { ResultsSummary } from "@/lib/engine/progress";
import { Button, ErrorText, Label, Muted } from "@/components/ui";
import { Sparkline } from "./Sparkline";
import { formatScore } from "./format";

export function ResultsScreen({ result, summary, history, onAgain, onNext, nextLabel = "Next", offerLevelUp, onLevelUp }: {
  result: DrillResult;
  summary: ResultsSummary | null;
  history: number[];
  onAgain?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  offerLevelUp?: boolean;
  /** Saves the higher level. Rejects if it could not be saved; the screen shows the error and lets the user retry. */
  onLevelUp?: () => Promise<void>;
}) {
  const def = DRILLS[result.drillId];
  const [levelUp, setLevelUp] = useState<{ status: "idle" | "saving" | "saved" } | { status: "failed"; message: string }>({ status: "idle" });

  async function acceptLevelUp() {
    if (!onLevelUp || levelUp.status === "saving" || levelUp.status === "saved") return;
    setLevelUp({ status: "saving" });
    try {
      await onLevelUp();
      setLevelUp({ status: "saved" });
    } catch (e) {
      setLevelUp({ status: "failed", message: (e as Error).message });
    }
  }

  const unit = (d: number) => (result.drillId === "snap" ? `${Math.abs(Math.round(d))} ms` : `${Math.abs(d)}`);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Label>{def.name} · {result.mode === "standard" ? "standard test" : result.mode === "training" ? `level ${result.levelStart}` : "result"}</Label>
        <p className="text-6xl font-semibold tabular-nums tracking-tight">{formatScore(result.drillId, result.score)}</p>
      </div>
      {result.endedEarly && <Muted>Ended early to avoid tiring you out.</Muted>}
      {result.accuracy !== null && <p className="text-gray-700">Accuracy {Math.round(result.accuracy * 100)}%</p>}
      {summary && (
        <ul className="flex flex-col gap-1 text-gray-700">
          {summary.isNewPb && <li>New personal best at this level.</li>}
          {!summary.isNewPb && summary.pb !== null && summary.pbDelta !== null && (
            <li>PB at this level: {formatScore(result.drillId, summary.pb)} ({summary.pbDelta === 0 ? "equal" : `${unit(summary.pbDelta)} ${(summary.pbDelta > 0) === def.higherIsBetter ? "better" : "off"}`})</li>
          )}
        </ul>
      )}
      <span className="text-gray-400"><Sparkline values={history} width={180} height={40} /></span>
      {offerLevelUp && onLevelUp && (
        <div className="flex flex-col gap-2 rounded-md border border-gray-200 bg-white p-4 shadow-sm">
          {levelUp.status === "saved" ? (
            <p role="status">Level up saved. Your next {def.name} run starts one level higher.</p>
          ) : (
            <>
              <p>You matched or beat your best twice in a row. Try the next level?</p>
              {levelUp.status === "failed" && <ErrorText>{levelUp.message} Your level did not change.</ErrorText>}
              <Button variant="secondary" disabled={levelUp.status === "saving"} onClick={acceptLevelUp}>
                {levelUp.status === "saving" ? "Saving…" : levelUp.status === "failed" ? "Try again" : "Level up"}
              </Button>
            </>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {/* Wait for a level up to be saved, so the next run uses the right level. */}
        {onAgain && <Button variant="secondary" disabled={levelUp.status === "saving"} onClick={onAgain}>Again</Button>}
        {onNext && <Button disabled={levelUp.status === "saving"} onClick={onNext}>{nextLabel}</Button>}
      </div>
    </div>
  );
}
