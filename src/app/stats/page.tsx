"use client";

import { createClient } from "@/lib/supabase/client";
import { loadStats } from "@/lib/db/load";
import { batteryStatus } from "@/lib/engine/battery";
import { buildStats } from "@/lib/engine/stats";
import { useLoad } from "@/lib/use-load";
import { SkillCard } from "@/components/stats/SkillCard";
import { StatsSummary } from "@/components/stats/StatsSummary";
import { DailyScoreChart } from "@/components/stats/DailyScoreChart";
import { Card, ErrorText, Label, LinkButton, Loading, Page } from "@/components/ui";

const load = () => loadStats(createClient());

/** Your stats: Day One, progress since and each skill as charts. Always here; never pushed at you. */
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
        <Label>Daily score</Label>
        <Card><DailyScoreChart days={data.daily} /></Card>
      </section>

      <section className="flex flex-col gap-3">
        <Label>Each skill</Label>
        {stats.drills.map((d) => (
          <SkillCard key={d.drillId} d={d} />
        ))}
      </section>
      <div><LinkButton href="/" variant="secondary">Back</LinkButton></div>
    </Page>
  );
}
