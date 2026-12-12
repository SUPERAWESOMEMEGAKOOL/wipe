"use client";

import { DRILLS } from "@/lib/drills/registry";
import type { DrillResult } from "@/lib/drills/types";
import type { ResultsSummary } from "@/lib/engine/progress";
import { Button } from "@/components/ui";
import { Sparkline } from "./Sparkline";
import { formatChange, formatScore } from "./format";

export function ResultsScreen({ result, summary, history, onAgain, onNext, nextLabel = "Next", offerLevelUp, onLevelUp }: {
  result: DrillResult;
  summary: ResultsSummary | null;
  history: number[];
  onAgain?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  offerLevelUp?: boolean;
  onLevelUp?: () => void;
}) {
  const def = DRILLS[result.drillId];
  const unit = (d: number) => (result.drillId === "snap" ? `${Math.abs(Math.round(d))} ms` : `${Math.abs(d)}`);
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">{def.name}</h2>
      <p className="text-5xl font-bold">{formatScore(result.drillId, result.score)}</p>
      {result.endedEarly && <p className="text-gray-600">Ended early to avoid tiring you out.</p>}
      {result.accuracy !== null && <p>Accuracy: {Math.round(result.accuracy * 100)}%</p>}
      {summary && (
        <ul className="flex flex-col gap-1">
          {summary.isNewPb && <li>New personal best at this level.</li>}
          {!summary.isNewPb && summary.pb !== null && summary.pbDelta !== null && (
            <li>PB at this level: {formatScore(result.drillId, summary.pb)} ({summary.pbDelta === 0 ? "equal" : `${unit(summary.pbDelta)} ${(summary.pbDelta > 0) === def.higherIsBetter ? "better" : "off"}`})</li>
          )}
          {summary.vsDayOne !== null && <li>{formatChange(summary.vsDayOne)} vs Day One</li>}
        </ul>
      )}
      <Sparkline values={history} />
      {offerLevelUp && onLevelUp && (
        <div className="flex flex-col gap-2 rounded border border-gray-300 p-3">
          <p>You matched or beat your best twice in a row. Try the next level?</p>
          <Button variant="secondary" onClick={onLevelUp}>Level up</Button>
        </div>
      )}
      <div className="flex gap-3">
        {onAgain && <Button variant="secondary" onClick={onAgain}>Again</Button>}
        {onNext && <Button onClick={onNext}>{nextLabel}</Button>}
      </div>
    </div>
  );
}
