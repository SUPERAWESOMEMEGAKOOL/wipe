"use client";

import { createClient } from "@/lib/supabase/client";
import { loadStats } from "@/lib/db/load";
import { DRILLS } from "@/lib/drills/registry";
import { batteryStatus } from "@/lib/engine/battery";
import { buildStats } from "@/lib/engine/stats";
import { useLoad } from "@/lib/use-load";
import { formatChange, formatScore } from "@/components/drill/format";
import { Sparkline } from "@/components/drill/Sparkline";
import { StatsSummary } from "@/components/stats/StatsSummary";
import { ErrorText, LinkButton, Loading, Page } from "@/components/ui";

const SKILL_LABEL = { memory: "Memory", thinking: "Thinking", language: "Language", reaction: "Reaction time", arithmetic: "Arithmetic" } as const;
const load = () => loadStats(createClient());
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/** Your stats: Day One, progress since, today's rounds and each skill in detail. Always here; never pushed at you. */
export default function StatsPage() {
  const { data, error } = useLoad(load, "stats");
  if (error) return <Page title="Stats"><ErrorText>{error}</ErrorText></Page>;
  if (!data) return <Page title="Stats"><Loading /></Page>;
  const now = new Date();
  if (!batteryStatus(data.results, now).baselineComplete) {
    return <Page title="Stats"><p>Finish your baseline test to see your stats.</p><LinkButton href="/baseline">Go to baseline</LinkButton></Page>;
  }
  const stats = buildStats(data.results, data.runs, data.states, now);

  return (
    <Page title="Stats">
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Overview</h2>
        <StatsSummary stats={stats} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Today</h2>
        {stats.today.length === 0 ? (
          <p className="text-gray-600">No rounds yet today.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {stats.today.map((r, i) => (
              <li key={i}>
                {time(r.startedAt)} · {DRILLS[r.drillId].name} ({r.mode === "standard" ? "standard test" : `level ${r.level}`}): {formatScore(r.drillId, r.score)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Each skill</h2>
        {stats.drills.map((d) => (
          <div key={d.drillId} className="flex flex-col gap-1 border-b border-gray-200 pb-3">
            <h3 className="font-semibold">{SKILL_LABEL[DRILLS[d.drillId].skill]} · {DRILLS[d.drillId].name}</h3>
            <p>Day One: {d.dayOne ? `${formatScore(d.drillId, d.dayOne.score)} (${day(d.dayOne.takenAt)})` : "—"}</p>
            <p>
              Now: {d.now === null ? "no standard test yet" : formatScore(d.drillId, d.now)}
              {d.change && ` (${formatChange(d.change)} vs Day One)`}
            </p>
            {d.bestStandard !== null && <p>Best standard test: {formatScore(d.drillId, d.bestStandard)} ({d.standardCount} {d.standardCount === 1 ? "test" : "tests"})</p>}
            {d.lastCheckpoint && <p>Checkpoint {d.lastCheckpoint.number}: {formatScore(d.drillId, d.lastCheckpoint.score)}</p>}
            {d.level !== null && (
              <p>Training level {d.level}{d.bestAtLevel !== null && `, best at this level: ${formatScore(d.drillId, d.bestAtLevel)}`}</p>
            )}
            <Sparkline values={d.chart} />
          </div>
        ))}
      </section>
      <LinkButton href="/home" variant="secondary">Back</LinkButton>
    </Page>
  );
}
