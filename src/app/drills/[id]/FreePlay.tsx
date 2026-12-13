"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getDrillRuns, getProfile, getSkillStates, getTestResults, markPracticed, upsertSkillState } from "@/lib/db/queries";
import { ensureSkillStates } from "@/lib/db/setup";
import { newRunId, recordRun, type RecordedRun } from "@/lib/db/record-run";
import { DRILLS, SKILL_LABEL } from "@/lib/drills/registry";
import { formatScore } from "@/components/drill/format";
import type { DrillId, DrillMode, DrillResult } from "@/lib/drills/types";
import { batteryStatus, dayOneScores } from "@/lib/engine/battery";
import { useLoad } from "@/lib/use-load";
import { DRILL_COMPONENTS } from "@/components/drills";
import { ResultsScreen } from "@/components/drill/ResultsScreen";
import { Sparkline } from "@/components/drill/Sparkline";
import { Button, Card, ErrorText, Label, LinkButton, Loading, Muted, Page } from "@/components/ui";

export function FreePlay({ drillId }: { drillId: DrillId }) {
  const def = DRILLS[drillId];
  const { data, error, reload, fresh } = useLoad(async () => {
    const sb = createClient();
    const [runs, results, loadedStates, profile] = await Promise.all([
      getDrillRuns(sb, drillId), getTestResults(sb), getSkillStates(sb), getProfile(sb),
    ]);
    const baselineComplete = batteryStatus(results, new Date()).baselineComplete;
    const dayOne = dayOneScores(results);
    const states = baselineComplete ? await ensureSkillStates(sb, dayOne, loadedStates) : null;
    return {
      runs, baselineComplete, state: states?.[drillId] ?? null, dayOne: dayOne[drillId],
      practiced: profile.settings.practiced.includes(drillId),
    };
  }, `drill:${drillId}`);
  const [playing, setPlaying] = useState<{ mode: DrillMode; key: number } | null>(null);
  /**
   * The data from before the last run, once it is out of date (a run or a level up changed the level).
   * Until the reload brings newer data, the page waits: a drill started on the old data would play the
   * old level and, when saved, write the old level back (undoing a level up).
   */
  const [staleData, setStaleData] = useState<unknown>(null);
  const [last, setLast] = useState<{ result: DrillResult; recorded: RecordedRun } | null>(null);
  const [saveError, setSaveError] = useState("");
  /** A finished run that could not be saved yet, kept so the user can retry. */
  const [unsaved, setUnsaved] = useState<{ result: DrillResult; runId: string } | null>(null);
  const [saving, setSaving] = useState(false);
  /** Practised during this visit (the saved list catches up on the next load). */
  const [justPracticed, setJustPracticed] = useState(false);

  if (error) return <Page title={def.name}><ErrorText>{error}</ErrorText></Page>;
  if (!data) return <Page title={def.name}><Loading /></Page>;
  if (!data.baselineComplete) {
    return <Page title={def.name}><p>Finish your baseline test first. It becomes your Day One.</p><LinkButton href="/baseline">Go to baseline</LinkButton></Page>;
  }
  if (data === staleData) return <Page title={def.name}><Loading /></Page>;
  const level = data.state?.currentLevel ?? 1;

  /** Leaves the results screen and reloads; the page waits for the new data (see staleData). */
  function refresh() {
    setLast(null);
    setStaleData(data);
    reload();
  }

  async function save(result: DrillResult, runId: string) {
    if (!data) return;
    setSaving(true);
    setSaveError("");
    try {
      const recorded = await recordRun(createClient(), result, null, data.state, data.runs, data.dayOne, runId);
      setUnsaved(null);
      setLast({ result, recorded });
    } catch (e) {
      setUnsaved({ result, runId });
      setSaveError((e as Error).message);
    }
    setSaving(false);
  }

  function onFinish(result: DrillResult) {
    // Unmount the drill before saving, so it cannot finish a second time.
    setPlaying(null);
    if (result.mode === "practice") {
      // A practice try is never saved as a run; it only retires the practice option.
      setJustPracticed(true);
      markPracticed(createClient(), drillId).catch(() => {});
      return;
    }
    return save(result, newRunId());
  }

  /** Saves the higher level; throws if it fails (the results screen shows the error and a retry). */
  async function levelUp() {
    if (!last) return;
    await upsertSkillState(createClient(), { ...last.recorded.state, currentLevel: last.recorded.state.currentLevel + 1 });
  }

  if (saving) return <Page><p>Saving…</p></Page>;

  if (unsaved) {
    return (
      <Page title={def.name}>
        <ErrorText>{saveError}</ErrorText>
        <p>Your result ({formatScore(drillId, unsaved.result.score)}) is kept here until it is saved.</p>
        <div className="flex gap-3">
          <Button onClick={() => save(unsaved.result, unsaved.runId)}>Try saving again</Button>
          <Button variant="secondary" onClick={() => { setUnsaved(null); setSaveError(""); }}>Discard this run</Button>
        </div>
      </Page>
    );
  }

  if (playing) {
    const Drill = DRILL_COMPONENTS[drillId];
    return <Page><Drill key={playing.key} mode={playing.mode} level={level} onFinish={onFinish} /></Page>;
  }

  if (last) {
    return (
      <Page>
        <ResultsScreen
          result={last.result} summary={last.recorded.summary} history={last.recorded.history}
          offerLevelUp={last.recorded.offerLevelUp} onLevelUp={levelUp}
          onAgain={() => { refresh(); setPlaying({ mode: last.result.mode, key: Date.now() }); }}
          onNext={refresh} nextLabel="Back"
        />
      </Page>
    );
  }

  const training = data.runs.filter((r) => r.mode === "training").map((r) => r.score);
  const standard = data.runs.filter((r) => r.mode === "standard").map((r) => r.score);
  return (
    <Page title={def.name} label={SKILL_LABEL[def.skill]}>
      <ErrorText>{saveError}</ErrorText>
      <Card>
        <Label>Training level</Label>
        <p className="text-3xl font-semibold tabular-nums tracking-tight">{level}</p>
      </Card>
      <div className="flex flex-wrap gap-3">
        {/* Wait for fresh data: the level shown at once may be from the last visit. */}
        <Button disabled={!fresh} onClick={() => setPlaying({ mode: "training", key: Date.now() })}>Train</Button>
        <Button variant="secondary" disabled={!fresh} onClick={() => setPlaying({ mode: "standard", key: Date.now() })}>Standard test</Button>
        {/* Offered until it has been done once. */}
        {!data.practiced && !justPracticed && (
          <Button variant="secondary" disabled={!fresh} onClick={() => setPlaying({ mode: "practice", key: Date.now() })}>Practice</Button>
        )}
      </div>
      <Muted>The standard test uses the same settings as your baseline, so you can compare it with your earlier standard tests.</Muted>
      {(standard.length > 1 || training.length > 1) && (
        <div className="grid grid-cols-2 gap-3">
          {standard.length > 1 && <Card><Label>Standard tests</Label><span className="text-gray-400"><Sparkline values={standard} /></span></Card>}
          {training.length > 1 && <Card><Label>Training</Label><span className="text-gray-400"><Sparkline values={training} /></span></Card>}
        </div>
      )}
      <div><LinkButton href="/" variant="secondary">Back</LinkButton></div>
    </Page>
  );
}
