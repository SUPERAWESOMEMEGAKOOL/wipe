"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createSession, getProfile } from "@/lib/db/queries";
import { ensureSkillStates } from "@/lib/db/setup";
import { loadHistory } from "@/lib/db/load";
import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";
import { batteryStatus, dayOneScores, lastStandardAt, standardScores } from "@/lib/engine/battery";
import { planSession, withStandardTest } from "@/lib/engine/planner";
import { progressIndex } from "@/lib/engine/progress";
import { useLoad } from "@/lib/use-load";
import { SessionRunner } from "@/components/SessionRunner";
import { Button, ErrorText, LinkButton, Loading, Page } from "@/components/ui";

async function loadToday() {
  const sb = createClient();
  const [profile, { results, runs }] = await Promise.all([getProfile(sb), loadHistory(sb)]);
  const dayOne = dayOneScores(results);
  // Creates any missing starting levels (e.g. the user left right after the last baseline test).
  const states = await ensureSkillStates(sb, dayOne);
  const per = <T,>(f: (d: DrillId) => T) => Object.fromEntries(DRILL_ORDER.map((d) => [d, f(d)])) as Record<DrillId, T>;
  const now = new Date();
  const drills = planSession({
    now,
    length: profile.settings.sessionLength,
    lastPlayed: per((d) => (states[d]?.lastPlayedAt ? new Date(states[d].lastPlayedAt) : null)),
    gains: per((d) => (dayOne[d] === null ? null : progressIndex(dayOne[d], standardScores(d, results, runs[d]), DRILLS[d].higherIsBetter))),
  });
  // One weekly standard test per session keeps "vs Day One" and the weakest-skill extras fed.
  const plan = withStandardTest(drills, per((d) => lastStandardAt(d, results, runs[d])), now);
  return { profile, states, results, runs, dayOne, plan };
}

export default function TodayPage() {
  const { data, error } = useLoad(loadToday);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [startError, setStartError] = useState("");

  if (error) return <Page title="Today's training"><ErrorText>{error}</ErrorText></Page>;
  if (!data) return <Page title="Today's training"><Loading /></Page>;
  if (!batteryStatus(data.results, new Date()).baselineComplete) {
    return <Page title="Today's training"><p>Finish your baseline test first.</p><LinkButton href="/baseline">Go to baseline</LinkButton></Page>;
  }

  if (sessionId) {
    return (
      <Page title="Today's training">
        <SessionRunner sessionId={sessionId} plan={data.plan} initialStates={data.states} runs={data.runs} dayOne={data.dayOne} />
      </Page>
    );
  }

  const minutes = Math.round(data.plan.reduce((t, p) => t + DRILLS[p.drillId].estimatedSeconds, 0) / 60);
  return (
    <Page title="Today's training">
      <p>About {minutes} minutes ({data.profile.settings.sessionLength} session):</p>
      <ol className="list-decimal pl-6">
        {data.plan.map((p, i) => <li key={i}>{DRILLS[p.drillId].name}{p.mode === "standard" ? " — weekly standard test" : ""}</li>)}
      </ol>
      <ErrorText>{startError}</ErrorText>
      <Button onClick={async () => {
        try { setSessionId(await createSession(createClient(), data.plan)); }
        catch (e) { setStartError((e as Error).message); }
      }}>Start</Button>
      <LinkButton href="/home" variant="secondary">Back</LinkButton>
    </Page>
  );
}
