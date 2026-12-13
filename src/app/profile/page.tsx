"use client";

import { createClient } from "@/lib/supabase/client";
import { loadHistory } from "@/lib/db/load";
import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import { batteryStatus, dayOneScores, standardScores } from "@/lib/engine/battery";
import { progressVsDayOne } from "@/lib/engine/progress";
import { useLoad } from "@/lib/use-load";
import { formatChange, formatScore } from "@/components/drill/format";
import { Sparkline } from "@/components/drill/Sparkline";
import { ErrorText, LinkButton, Loading, Page } from "@/components/ui";

const SKILL_LABEL = { memory: "Memory", thinking: "Thinking", language: "Language", reaction: "Reaction time", arithmetic: "Arithmetic" } as const;

export default function ProfilePage() {
  const { data, error } = useLoad(() => loadHistory(createClient()));
  if (error) return <Page title="Your profile"><ErrorText>{error}</ErrorText></Page>;
  if (!data) return <Page title="Your profile"><Loading /></Page>;

  const status = batteryStatus(data.results, new Date());
  if (!status.baselineComplete) {
    return <Page title="Your profile"><p>Finish your baseline test to see your profile.</p><LinkButton href="/baseline">Go to baseline</LinkButton></Page>;
  }
  const dayOne = dayOneScores(data.results);
  const lastCheckpoint = status.checkpointNumbers.filter((n) => n !== status.activeCheckpoint?.number).at(-1) ?? null;

  return (
    <Page title="Your profile">
      <p className="text-sm text-gray-600">Each skill compared with your own Day One. Progress uses your standard tests and checkpoints.</p>
      <ul className="flex flex-col gap-4">
        {DRILL_ORDER.map((d) => {
          const def = DRILLS[d];
          const scores = standardScores(d, data.results, data.runs[d]);
          const progress = dayOne[d] === null ? null : progressVsDayOne(dayOne[d], scores, def.higherIsBetter);
          const cp = lastCheckpoint === null ? null : data.results.find((r) => r.kind === "checkpoint" && r.checkpointNumber === lastCheckpoint && r.drillId === d);
          return (
            <li key={d} className="flex flex-col gap-1 border-b border-gray-200 pb-3">
              <h2 className="font-semibold">{SKILL_LABEL[def.skill]} · {def.name}</h2>
              <p>Day One: {dayOne[d] === null ? "—" : formatScore(d, dayOne[d])}</p>
              {cp && <p>Checkpoint {lastCheckpoint}: {formatScore(d, cp.rawScore)}</p>}
              <p>{progress === null ? "Not enough data yet — take a standard test to compare." : `${formatChange(progress)} vs Day One`}</p>
              <Sparkline values={[...(dayOne[d] === null ? [] : [dayOne[d]]), ...scores]} />
            </li>
          );
        })}
      </ul>
      <LinkButton href="/home" variant="secondary">Back</LinkButton>
    </Page>
  );
}
