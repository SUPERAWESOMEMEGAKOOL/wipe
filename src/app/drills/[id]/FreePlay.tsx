"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getDrillRuns, getTestResults, upsertSkillState } from "@/lib/db/queries";
import { ensureSkillStates } from "@/lib/db/setup";
import { recordRun, type RecordedRun } from "@/lib/db/record-run";
import { DRILLS } from "@/lib/drills/registry";
import type { DrillId, DrillMode, DrillResult } from "@/lib/drills/types";
import { batteryStatus, dayOneScores } from "@/lib/engine/battery";
import { useLoad } from "@/lib/use-load";
import { DRILL_COMPONENTS } from "@/components/drills";
import { ResultsScreen } from "@/components/drill/ResultsScreen";
import { Sparkline } from "@/components/drill/Sparkline";
import { Button, ErrorText, LinkButton, Loading, Page } from "@/components/ui";

export function FreePlay({ drillId }: { drillId: DrillId }) {
  const def = DRILLS[drillId];
  const { data, error, reload } = useLoad(async () => {
    const sb = createClient();
    const [runs, results] = await Promise.all([getDrillRuns(sb, drillId), getTestResults(sb)]);
    const baselineComplete = batteryStatus(results, new Date()).baselineComplete;
    const dayOne = dayOneScores(results);
    const states = baselineComplete ? await ensureSkillStates(sb, dayOne) : null;
    return { runs, baselineComplete, state: states?.[drillId] ?? null, dayOne: dayOne[drillId] };
  });
  const [playing, setPlaying] = useState<{ mode: DrillMode; key: number } | null>(null);
  const [last, setLast] = useState<{ result: DrillResult; recorded: RecordedRun } | null>(null);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  if (error) return <Page title={def.name}><ErrorText>{error}</ErrorText></Page>;
  if (!data) return <Page title={def.name}><Loading /></Page>;
  if (!data.baselineComplete) {
    return <Page title={def.name}><p>Finish your baseline test first. It becomes your Day One.</p><LinkButton href="/baseline">Go to baseline</LinkButton></Page>;
  }
  const level = data.state?.currentLevel ?? 1;

  async function onFinish(result: DrillResult) {
    if (!data) return;
    // Unmount the drill before saving, so it cannot finish a second time.
    setPlaying(null);
    setSaving(true);
    try {
      const recorded = await recordRun(createClient(), result, null, data.state, data.runs, data.dayOne);
      setLast({ result, recorded });
    } catch (e) {
      setSaveError((e as Error).message);
    }
    setSaving(false);
  }

  async function levelUp() {
    if (!last) return;
    await upsertSkillState(createClient(), { ...last.recorded.state, currentLevel: last.recorded.state.currentLevel + 1 });
    setLast({ ...last, recorded: { ...last.recorded, offerLevelUp: false } });
  }

  if (saving) return <Page><p>Saving…</p></Page>;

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
          onAgain={() => { const mode = last.result.mode; setLast(null); reload(); setPlaying({ mode, key: Date.now() }); }}
          onNext={() => { setLast(null); reload(); }} nextLabel="Back"
        />
      </Page>
    );
  }

  const training = data.runs.filter((r) => r.mode === "training").map((r) => r.score);
  const standard = data.runs.filter((r) => r.mode === "standard").map((r) => r.score);
  return (
    <Page title={def.name}>
      <ErrorText>{saveError}</ErrorText>
      <p>Training level: {level}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => setPlaying({ mode: "training", key: Date.now() })}>Train</Button>
        <Button variant="secondary" onClick={() => setPlaying({ mode: "standard", key: Date.now() })}>Standard test</Button>
      </div>
      <p className="text-sm text-gray-600">The standard test uses the same settings as your baseline, so it counts toward “vs Day One”.</p>
      {standard.length > 1 && <div><p className="text-sm">Standard tests</p><Sparkline values={standard} /></div>}
      {training.length > 1 && <div><p className="text-sm">Training</p><Sparkline values={training} /></div>}
      <LinkButton href="/home" variant="secondary">Back</LinkButton>
    </Page>
  );
}
