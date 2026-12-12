"use client";

import { useState } from "react";
import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import { createClient } from "@/lib/supabase/client";
import { saveTestResult } from "@/lib/db/queries";
import { DRILL_COMPONENTS } from "@/components/drills";
import { formatScore } from "@/components/drill/format";
import { Button, ErrorText, LinkButton } from "@/components/ui";

type Stage = "practice" | "test" | "saved";

/**
 * Runs the 5-drill battery used for the baseline (Day One) and every checkpoint.
 * Each drill: a practice try (not saved) → the test (saved) → "Next skill" or "Take a break".
 * Finished drills are skipped, so the user can stop between skills and come back.
 */
export function BatteryRunner({ kind, checkpointNumber, done, onComplete }: {
  kind: "baseline" | "checkpoint";
  checkpointNumber: number | null;
  done: DrillId[];
  onComplete: () => void;
}) {
  const [finished, setFinished] = useState<DrillId[]>(done);
  const [stage, setStage] = useState<Stage>("practice");
  const [last, setLast] = useState<DrillResult | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const current = DRILL_ORDER.find((d) => !finished.includes(d));

  async function save(result: DrillResult) {
    setSaving(true);
    setError("");
    try {
      // "already-saved" (e.g. a double click or refresh) counts as success.
      await saveTestResult(createClient(), {
        kind, checkpointNumber, drillId: result.drillId, rawScore: result.score, details: result,
      });
      setLast(result);
      setFinished((f) => [...f, result.drillId]);
      setStage("saved");
    } catch (e) {
      setError((e as Error).message);
      setLast(result);
    } finally {
      setSaving(false);
    }
  }

  const progress = <p className="text-sm text-gray-600">Skill {Math.min(finished.length + 1, 5)} of 5</p>;

  if (stage === "saved" && last) {
    const allDone = current === undefined;
    return (
      <div className="flex flex-col gap-4">
        <p>{DRILLS[last.drillId].name}: <strong>{formatScore(last.drillId, last.score)}</strong> — saved.</p>
        {allDone ? (
          <Button onClick={onComplete}>See results</Button>
        ) : (
          <div className="flex gap-3">
            <Button onClick={() => setStage("practice")}>Next skill: {DRILLS[current].name}</Button>
            <LinkButton href="/home" variant="secondary">Take a break</LinkButton>
          </div>
        )}
      </div>
    );
  }

  if (!current) {
    return <Button onClick={onComplete}>See results</Button>;
  }

  if (error && last) {
    return (
      <div className="flex flex-col gap-4">
        <ErrorText>{error}</ErrorText>
        <Button disabled={saving} onClick={() => save(last)}>Try saving again</Button>
      </div>
    );
  }

  const Drill = DRILL_COMPONENTS[current];
  if (stage === "practice") {
    return (
      <div className="flex flex-col gap-4">
        {progress}
        <Drill key={`${current}-practice`} mode="practice" level={1} onFinish={() => setStage("test")} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {progress}
      <p className="text-sm">Practice done. Now the real test.</p>
      {saving ? <p>Saving…</p> : <Drill key={`${current}-test`} mode="baseline" level={1} onFinish={save} />}
    </div>
  );
}
