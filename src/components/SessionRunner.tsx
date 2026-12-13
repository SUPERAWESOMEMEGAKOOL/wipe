"use client";

import { useState } from "react";
import { DRILLS } from "@/lib/drills/registry";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import type { SkillState } from "@/lib/engine/skill-state";
import { startLevelFor } from "@/lib/engine/after-run";
import type { PlannedDrill } from "@/lib/engine/planner";
import { createClient } from "@/lib/supabase/client";
import { completeSession, upsertSkillState } from "@/lib/db/queries";
import { newRunId, recordRun, type RecordedRun } from "@/lib/db/record-run";
import { DRILL_COMPONENTS } from "@/components/drills";
import { ResultsScreen } from "@/components/drill/ResultsScreen";
import { formatScore } from "@/components/drill/format";
import { Button, ErrorText, Label, LinkButton, Muted } from "@/components/ui";

/** A round of the session that is finished, for the end-of-session summary. */
export type DoneRound = { drillId: DrillId; score: number; level: number; standard: boolean };
export const doneRound = (r: DrillResult): DoneRound =>
  ({ drillId: r.drillId, score: r.score, level: r.levelStart, standard: r.mode === "standard" });

/**
 * Runs today's planned drills one by one, saving each run. Ends with a summary — no endless loop.
 * A session picked up again after a refresh starts at startIndex, with the rounds already saved.
 */
export function SessionRunner({ sessionId, plan, initialStates, runs, dayOne, startIndex = 0, alreadyDone = [] }: {
  sessionId: string;
  plan: PlannedDrill[];
  initialStates: Record<DrillId, SkillState | null>;
  runs: Record<DrillId, DrillResult[]>;
  dayOne: Record<DrillId, number | null>;
  startIndex?: number;
  alreadyDone?: DoneRound[];
}) {
  const [index, setIndex] = useState(startIndex);
  const [states, setStates] = useState(initialStates);
  const [history, setHistory] = useState(runs);
  const [last, setLast] = useState<{ result: DrillResult; recorded: RecordedRun } | null>(null);
  const [done, setDone] = useState<DoneRound[]>(alreadyDone);
  const [error, setError] = useState("");
  /** A finished run that could not be saved yet. It is kept so the user can retry instead of replaying. */
  const [unsaved, setUnsaved] = useState<{ result: DrillResult; runId: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(result: DrillResult, runId: string) {
    setBusy(true);
    setError("");
    try {
      const recorded = await recordRun(createClient(), result, sessionId, states[result.drillId], history[result.drillId], dayOne[result.drillId], runId);
      setUnsaved(null);
      setStates((s) => ({ ...s, [result.drillId]: recorded.state }));
      setHistory((h) => ({ ...h, [result.drillId]: [...h[result.drillId], result] }));
      setDone((d) => [...d, doneRound(result)]);
      setLast({ result, recorded });
    } catch (e) {
      setUnsaved({ result, runId });
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const onFinish = (result: DrillResult) => save(result, newRunId());

  function skipUnsaved() {
    setUnsaved(null);
    setError("");
    next();
  }

  /** Saves the higher level; throws if it fails (the results screen shows the error and a retry). */
  async function levelUp() {
    if (!last) return;
    const s = { ...last.recorded.state, currentLevel: last.recorded.state.currentLevel + 1 };
    await upsertSkillState(createClient(), s);
    // Later rounds of this drill in the session start from the new level.
    setStates((all) => ({ ...all, [s.drillId]: s }));
  }

  async function next() {
    setLast(null);
    if (index + 1 >= plan.length) await completeSession(createClient(), sessionId).catch(() => {});
    setIndex(index + 1);
  }

  if (index >= plan.length) {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">Done for today</h2>
        <ul className="flex flex-col divide-y divide-gray-100 rounded-md border border-gray-200 bg-white shadow-sm">
          {done.map((d, i) => (
            <li key={i} className="flex items-center justify-between gap-4 px-4 py-3">
              <span>{DRILLS[d.drillId].name}<span className="text-gray-500"> · {d.standard ? "standard test" : `level ${d.level}`}</span></span>
              <span className="font-medium tabular-nums">{formatScore(d.drillId, d.score)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          <LinkButton href="/stats" variant="secondary">Stats</LinkButton>
          <LinkButton href="/">Done</LinkButton>
        </div>
      </div>
    );
  }

  if (busy) return <Muted>Saving…</Muted>;
  if (error && unsaved) {
    return (
      <div className="flex flex-col gap-3">
        <ErrorText>{error}</ErrorText>
        <p>Your {DRILLS[unsaved.result.drillId].name} result ({formatScore(unsaved.result.drillId, unsaved.result.score)}) is kept here until it is saved.</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => save(unsaved.result, unsaved.runId)}>Try saving again</Button>
          <Button variant="secondary" onClick={skipUnsaved}>Skip this run</Button>
        </div>
      </div>
    );
  }

  if (last) {
    return (
      <div className="flex flex-col gap-3">
        <Label>Round {index + 1} of {plan.length}</Label>
        <ResultsScreen
          result={last.result}
          summary={last.recorded.summary}
          history={last.recorded.history}
          offerLevelUp={last.recorded.offerLevelUp}
          onLevelUp={levelUp}
          onNext={next}
          nextLabel={index + 1 >= plan.length ? "Finish" : "Next"}
        />
      </div>
    );
  }

  const { drillId, mode } = plan[index];
  const Drill = DRILL_COMPONENTS[drillId];
  // Warm-up applies to the first training round of a drill (a standard test before it does not count).
  const firstTraining = plan.findIndex((p) => p.drillId === drillId && p.mode === "training") === index;
  const level = startLevelFor(drillId, states[drillId], firstTraining);
  return (
    <div className="flex flex-col gap-3">
      <Label>Round {index + 1} of {plan.length}{mode === "standard" ? " · weekly standard test, same settings as your baseline" : ""}</Label>
      <Drill key={`${index}-${drillId}`} mode={mode} level={level} onFinish={onFinish} />
    </div>
  );
}
