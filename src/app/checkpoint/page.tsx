"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getTestResults } from "@/lib/db/queries";
import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import { batteryStatus, dayOneScores } from "@/lib/engine/battery";
import { CHECKPOINT_DAYS, nextCheckpointNumber } from "@/lib/engine/checkpoint";
import { resultsSummary } from "@/lib/engine/progress";
import { useLoad } from "@/lib/use-load";
import { BatteryRunner } from "@/components/BatteryRunner";
import { formatChange, formatScore } from "@/components/drill/format";
import { ErrorText, LinkButton, Loading, Page } from "@/components/ui";
import type { TestResult } from "@/lib/db/types";

export default function CheckpointPage() {
  const { data: results, error, reload } = useLoad(() => getTestResults(createClient()));
  const [finishedNumber, setFinishedNumber] = useState<number | null>(null);
  /**
   * The results from before the last test was saved. The report waits until the reload replaces them,
   * so it never shows "—" for the test that was just taken.
   */
  const [staleResults, setStaleResults] = useState<unknown>(null);

  if (error) return <Page title="Checkpoint"><ErrorText>{error}</ErrorText></Page>;
  if (!results) return <Page title="Checkpoint"><Loading /></Page>;

  if (finishedNumber !== null) {
    return (
      <Page title={`Checkpoint ${finishedNumber}`}>
        {results === staleResults ? <Loading /> : <Report results={results} number={finishedNumber} />}
      </Page>
    );
  }

  const status = batteryStatus(results, new Date());
  if (!status.baselineComplete) {
    return <Page title="Checkpoint"><p>Finish your baseline test first.</p><LinkButton href="/baseline">Go to baseline</LinkButton></Page>;
  }
  if (!status.checkpointDue) {
    const next = new Date(new Date(status.lastBatteryAt as string).getTime() + CHECKPOINT_DAYS * 864e5);
    return (
      <Page title="Checkpoint">
        <p>Checkpoints come every {CHECKPOINT_DAYS} days. Your next one is available from {next.toLocaleDateString()}.</p>
        <LinkButton href="/home" variant="secondary">Back</LinkButton>
      </Page>
    );
  }

  const number = status.activeCheckpoint?.number ?? nextCheckpointNumber(status.checkpointNumbers);
  return (
    <Page title={`Checkpoint ${number}`}>
      {!status.activeCheckpoint && <p>The same five tests as your baseline, with the same settings. This shows how you compare with Day One.</p>}
      <BatteryRunner
        kind="checkpoint"
        checkpointNumber={number}
        done={status.activeCheckpoint?.done ?? []}
        onComplete={() => { setStaleResults(results); setFinishedNumber(number); reload(); }}
      />
    </Page>
  );
}

function Report({ results, number }: { results: TestResult[]; number: number }) {
  const dayOne = dayOneScores(results);
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">You vs Day One</h2>
      <table className="w-full text-left">
        <thead><tr><th>Skill</th><th>Day One</th><th>Now</th><th>Change</th></tr></thead>
        <tbody>
          {DRILL_ORDER.map((d) => {
            const now = results.find((r) => r.kind === "checkpoint" && r.checkpointNumber === number && r.drillId === d)?.rawScore ?? null;
            const change = now === null ? null : resultsSummary({ score: now, previousScoresAtLevel: [], dayOne: dayOne[d], higherIsBetter: DRILLS[d].higherIsBetter, comparableToDayOne: true }).vsDayOne;
            return (
              <tr key={d}>
                <td>{DRILLS[d].name}</td>
                <td>{dayOne[d] === null ? "—" : formatScore(d, dayOne[d])}</td>
                <td>{now === null ? "—" : formatScore(d, now)}</td>
                <td>{change === null ? "—" : formatChange(change)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="text-sm text-gray-600">These numbers show how you do on Wipe&apos;s tests. Scores often rise between the first and second test just from knowing the task better.</p>
      <LinkButton href="/home">Done</LinkButton>
    </div>
  );
}
