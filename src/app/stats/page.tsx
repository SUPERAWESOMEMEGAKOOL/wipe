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
import { Card, ErrorText, Label, LinkButton, Loading, Muted, Page } from "@/components/ui";

const SKILL_LABEL = { memory: "Memory", thinking: "Thinking", language: "Language", reaction: "Reaction time", arithmetic: "Arithmetic" } as const;
const load = () => loadStats(createClient());
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/** One number with its label, and an optional note under it. */
function Stat({ term, value, note }: { term: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt><Label>{term}</Label></dt>
      <dd className="text-base font-medium tabular-nums text-gray-900">{value}</dd>
      {note && <dd className="text-xs text-gray-500">{note}</dd>}
    </div>
  );
}

/** Your stats: Day One, progress since, today's rounds and each skill in detail. Always here; never pushed at you. */
export default function StatsPage() {
  const { data, error } = useLoad(load, "stats");
  if (error) return <Page title="Statistics"><ErrorText>{error}</ErrorText></Page>;
  if (!data) return <Page title="Statistics"><Loading /></Page>;
  const now = new Date();
  if (!batteryStatus(data.results, now).baselineComplete) {
    return <Page title="Statistics"><p>Finish your baseline test to see your stats.</p><LinkButton href="/baseline">Go to baseline</LinkButton></Page>;
  }
  const stats = buildStats(data, now);

  return (
    <Page title="Statistics">
      <section className="flex flex-col gap-3">
        <Label>Overview</Label>
        <Card><StatsSummary stats={stats} /></Card>
      </section>

      <section className="flex flex-col gap-3">
        <Label>Today</Label>
        {stats.today.length === 0 ? (
          <Muted>No rounds yet today.</Muted>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-100 rounded-md border border-gray-200 bg-white shadow-sm">
            {stats.today.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-4 px-4 py-3">
                <span>
                  <span className="mr-3 text-sm tabular-nums text-gray-400">{time(r.startedAt)}</span>
                  {DRILLS[r.drillId].name}
                  <span className="text-gray-500"> · {r.mode === "standard" ? "standard test" : `level ${r.level}`}</span>
                </span>
                <span className="font-medium tabular-nums">{formatScore(r.drillId, r.score)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <Label>Each skill</Label>
        {stats.drills.map((d) => (
          <Card key={d.drillId} className="gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <Label>{SKILL_LABEL[DRILLS[d.drillId].skill]}</Label>
                <h3 className="text-lg font-semibold tracking-tight">{DRILLS[d.drillId].name}</h3>
              </div>
              <span className="text-gray-400"><Sparkline values={d.chart} /></span>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <Stat term="Day One" value={d.dayOne ? formatScore(d.drillId, d.dayOne.score) : "—"} note={d.dayOne ? day(d.dayOne.takenAt) : undefined} />
              <Stat term="Now" value={d.now === null ? "—" : formatScore(d.drillId, d.now)} note={d.change ? `${formatChange(d.change)} vs Day One` : "no standard test yet"} />
              <Stat term="Best standard test" value={d.bestStandard === null ? "—" : formatScore(d.drillId, d.bestStandard)} note={`${d.standardCount} ${d.standardCount === 1 ? "test" : "tests"}`} />
              <Stat term="Training level" value={d.level === null ? "—" : String(d.level)} note={d.bestAtLevel !== null ? `best here: ${formatScore(d.drillId, d.bestAtLevel)}` : undefined} />
              {d.lastCheckpoint && <Stat term={`Checkpoint ${d.lastCheckpoint.number}`} value={formatScore(d.drillId, d.lastCheckpoint.score)} />}
            </dl>
          </Card>
        ))}
      </section>
      <div><LinkButton href="/" variant="secondary">Back</LinkButton></div>
    </Page>
  );
}
