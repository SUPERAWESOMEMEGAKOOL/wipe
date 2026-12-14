"use client";

import { useState } from "react";
import { DRILL_ORDER, DRILLS, SKILL_LABEL } from "@/lib/drills/registry";
import { useLoad } from "@/lib/use-load";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import { createClient } from "@/lib/supabase/client";
import { getProfile, markPracticed, saveTestResult } from "@/lib/db/queries";
import { friendlyError, withRetry } from "@/lib/retry";
import { DRILL_COMPONENTS } from "@/components/drills";
import { formatScore } from "@/components/drill/format";
import { Button, Card, ErrorText, Label, LinkButton, Loading, Muted } from "@/components/ui";

type Stage = "choose" | "practice" | "test" | "saved";

/**
 * Runs the battery (one test per skill, DRILL_ORDER) used for the baseline (Day One) and every checkpoint.
 * Each drill: a choice of "Take the test" or, until it has been done once, "Practice first" (a short try
 * that is not saved) → the test (saved) → "Next skill" or "Take a break".
 * Finished drills are skipped, so the user can stop between skills and come back.
 */
export function BatteryRunner({ kind, checkpointNumber, done, onComplete }: {
  kind: "baseline" | "checkpoint";
  checkpointNumber: number | null;
  done: DrillId[];
  onComplete: () => void;
}) {
  const [finished, setFinished] = useState<DrillId[]>(done);
  const [stage, setStage] = useState<Stage>("choose");
  /** Tests already practised (saved in the profile, so the option goes away on every device). */
  const practiced = useLoad(async () => (await getProfile(createClient())).settings.practiced);
  const [justPracticed, setJustPracticed] = useState<DrillId[]>([]);
  const [last, setLast] = useState<DrillResult | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const current = DRILL_ORDER.find((d) => !finished.includes(d));

  async function save(result: DrillResult) {
    setSaving(true);
    setError("");
    try {
      // "already-saved" (e.g. a double click or refresh) counts as success.
      // A dropped connection is retried by itself; a repeat that already arrived counts as saved.
      await withRetry(() => saveTestResult(createClient(), {
        kind, checkpointNumber, drillId: result.drillId, rawScore: result.score, details: result,
      }));
      setLast(result);
      setFinished((f) => [...f, result.drillId]);
      setStage("saved");
    } catch (e) {
      setError(friendlyError(e));
      setLast(result);
    } finally {
      setSaving(false);
    }
  }

  const step = Math.min(finished.length + 1, DRILL_ORDER.length);
  const progress = (
    <div className="flex items-center gap-3">
      <Label>Skill {step} of {DRILL_ORDER.length}</Label>
      <div className="flex gap-1" aria-hidden>
        {DRILL_ORDER.map((_, i) => i + 1).map((n) => <span key={n} className={`h-1 w-5 rounded-full ${n < step ? "bg-gray-900" : n === step ? "bg-gray-500" : "bg-gray-300"}`} />)}
      </div>
    </div>
  );

  if (stage === "saved" && last) {
    const allDone = current === undefined;
    return (
      <div className="flex flex-col gap-4">
        <Card>
          <Label>{DRILLS[last.drillId].name} · saved</Label>
          <p className="text-4xl font-semibold tabular-nums tracking-tight">{formatScore(last.drillId, last.score)}</p>
        </Card>
        {allDone ? (
          <Button onClick={onComplete}>See results</Button>
        ) : (
          <div className="flex gap-3">
            <Button onClick={() => setStage("choose")}>Next skill: {DRILLS[current].name}</Button>
            <LinkButton href="/" variant="secondary">Take a break</LinkButton>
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
  if (stage === "choose") {
    // If the practice list cannot be loaded, offer just the test rather than block it.
    const offerPractice = practiced.data !== null && !practiced.data.includes(current) && !justPracticed.includes(current);
    return (
      <div className="flex flex-col gap-4">
        {progress}
        <Card>
          <Label>{SKILL_LABEL[DRILLS[current].skill]}</Label>
          <h2 className="text-2xl font-semibold tracking-tight">{DRILLS[current].name}</h2>
          {offerPractice && <Muted>New to this one? A short practice try first does not count, and is offered only once.</Muted>}
        </Card>
        {practiced.data === null && !practiced.error ? <Loading /> : (
          <div className="flex flex-wrap gap-3">
            <Button autoFocus onClick={() => setStage("test")}>Take the test</Button>
            {offerPractice && <Button variant="secondary" onClick={() => setStage("practice")}>Practice first</Button>}
          </div>
        )}
      </div>
    );
  }
  if (stage === "practice") {
    return (
      <div className="flex flex-col gap-4">
        {progress}
        <Drill key={`${current}-practice`} mode="practice" level={1} onFinish={() => {
          setJustPracticed((p) => [...p, current]);
          // Not worth an error screen: if this fails, the practice is offered once more next time.
          markPracticed(createClient(), current).catch(() => {});
          setStage("choose");
        }} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {progress}
      {saving ? <Muted>Saving…</Muted> : <Drill key={`${current}-test`} mode="baseline" level={1} onFinish={save} />}
    </div>
  );
}
