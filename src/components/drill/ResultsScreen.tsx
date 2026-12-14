"use client";

import type { ReactNode } from "react";
import { DRILLS } from "@/lib/drills/registry";
import type { DrillResult } from "@/lib/drills/types";
import { Button, Label, Muted } from "@/components/ui";
import { Sparkline } from "./Sparkline";
import { formatScore } from "./format";

/** After a test: the big score, a line under it (points, or "Practice"), recent standard tests, Again and Back. */
export function ResultsScreen({ result, history, label, note, onAgain, onNext, nextLabel = "Next", busy = false }: {
  result: DrillResult;
  history: number[];
  /** Under the drill's name, e.g. "today's test" or "practice". */
  label: string;
  note?: ReactNode;
  onAgain?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  /** Waiting for fresh data (e.g. today's score) before another test can start. */
  busy?: boolean;
}) {
  const def = DRILLS[result.drillId];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Label>{def.name} · {label}</Label>
        <p className="text-6xl font-semibold tabular-nums tracking-tight">{formatScore(result.drillId, result.score)}</p>
      </div>
      {note}
      {result.endedEarly && <Muted>Ended early.</Muted>}
      {result.accuracy !== null && <p className="text-gray-700">Accuracy {Math.round(result.accuracy * 100)}%</p>}
      {history.length > 1 && <span className="text-gray-400"><Sparkline values={history} width={180} height={40} /></span>}
      <div className="flex flex-wrap gap-3">
        {onAgain && <Button variant="secondary" disabled={busy} onClick={onAgain}>Again</Button>}
        {onNext && <Button onClick={onNext}>{nextLabel}</Button>}
      </div>
    </div>
  );
}
