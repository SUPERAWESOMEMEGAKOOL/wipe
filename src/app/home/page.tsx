"use client";

import Link from "next/link";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadStats } from "@/lib/db/load";
import { getProfile, getTestResults } from "@/lib/db/queries";
import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import { batteryStatus } from "@/lib/engine/battery";
import { prefetchLoad, useLoad } from "@/lib/use-load";
import { loadToday } from "@/app/today/load-today";
import { SignOutButton } from "@/components/SignOutButton";
import { WeeklyRecap } from "@/components/WeeklyRecap";
import { ErrorText, LinkButton, Loading, Page } from "@/components/ui";

export default function HomePage() {
  const { data: results, error } = useLoad(() => getTestResults(createClient()), "results");
  const baselineComplete = results ? batteryStatus(results, new Date()).baselineComplete : false;

  // Load the main pages' data in the background, so they open straight away.
  useEffect(() => {
    if (!baselineComplete) return;
    prefetchLoad("today", loadToday);
    prefetchLoad("stats", () => loadStats(createClient()));
    prefetchLoad("profile", () => getProfile(createClient()));
  }, [baselineComplete]);

  if (error) return <Page title="Wipe"><ErrorText>{error}</ErrorText></Page>;
  if (!results) return <Page title="Wipe"><Loading /></Page>;

  const status = batteryStatus(results, new Date());

  if (!status.baselineComplete) {
    const started = status.baselineDone.length > 0;
    return (
      <Page title="Wipe">
        <p>{started ? `Baseline: ${status.baselineDone.length} of 5 skills done.` : "Start with a short baseline test. It becomes your Day One."}</p>
        <LinkButton href="/baseline">{started ? "Continue baseline" : "Start baseline"}</LinkButton>
        <SignOutButton />
      </Page>
    );
  }

  return (
    <Page title="Wipe">
      <WeeklyRecap results={results} />
      <LinkButton href="/today">Today&apos;s training</LinkButton>
      {status.checkpointDue && (
        <div className="flex flex-col gap-2 rounded border border-gray-300 p-3">
          <p>{status.activeCheckpoint ? "You have a checkpoint in progress." : "A checkpoint is available. It compares you with Day One."}</p>
          <LinkButton href="/checkpoint" variant="secondary">{status.activeCheckpoint ? "Continue checkpoint" : "Take checkpoint"}</LinkButton>
        </div>
      )}
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Drills</h2>
        <ul className="flex flex-col gap-1">
          {DRILL_ORDER.map((d) => <li key={d}><Link className="underline" href={`/drills/${d}`}>{DRILLS[d].name}</Link></li>)}
        </ul>
      </section>
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/stats" variant="secondary">Stats</LinkButton>
        <LinkButton href="/settings" variant="secondary">Settings</LinkButton>
        <SignOutButton />
      </div>
    </Page>
  );
}
