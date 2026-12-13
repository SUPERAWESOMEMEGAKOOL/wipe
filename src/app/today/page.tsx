"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { completeSession, createSession, getOpenSession, getProfile, getSessionRuns } from "@/lib/db/queries";
import { ensureSkillStates } from "@/lib/db/setup";
import { loadHistory } from "@/lib/db/load";
import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";
import { batteryStatus, dayOneScores, lastStandardAt, standardScores } from "@/lib/engine/battery";
import { planSession, withStandardTest, type PlannedDrill } from "@/lib/engine/planner";
import { progressIndex } from "@/lib/engine/progress";
import { parsePlannedDrills, resumePoint } from "@/lib/engine/resume";
import { useLoad } from "@/lib/use-load";
import { SessionRunner, doneRound, type DoneRound } from "@/components/SessionRunner";
import { Button, ErrorText, LinkButton, Loading, Page } from "@/components/ui";

/** A session to run: a new one (startIndex 0) or today's unfinished one, picked up where it stopped. */
type Active = { sessionId: string; plan: PlannedDrill[]; startIndex: number; done: DoneRound[] };

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

async function loadToday() {
  const sb = createClient();
  const now = new Date();
  const [profile, { results, runs }, open] = await Promise.all([
    getProfile(sb), loadHistory(sb), getOpenSession(sb, startOfDay(now)),
  ]);
  const dayOne = dayOneScores(results);
  // Creates any missing starting levels (e.g. the user left right after the last baseline test).
  const states = await ensureSkillStates(sb, dayOne);

  // Today's unfinished session (e.g. the page was refreshed): pick it up instead of starting a new one.
  let resume: Active | null = null;
  if (open) {
    const plan = parsePlannedDrills(open.plannedDrills);
    const saved = await getSessionRuns(sb, open.id);
    const startIndex = resumePoint(plan, saved);
    if (plan.length > 0 && startIndex < plan.length) resume = { sessionId: open.id, plan, startIndex, done: saved.map(doneRound) };
    // Every round was saved, but the page closed before "Finish": the session is done.
    else if (plan.length > 0) await completeSession(sb, open.id);
  }

  const per = <T,>(f: (d: DrillId) => T) => Object.fromEntries(DRILL_ORDER.map((d) => [d, f(d)])) as Record<DrillId, T>;
  const drills = planSession({
    now,
    length: profile.settings.sessionLength,
    lastPlayed: per((d) => (states[d]?.lastPlayedAt ? new Date(states[d].lastPlayedAt) : null)),
    gains: per((d) => (dayOne[d] === null ? null : progressIndex(dayOne[d], standardScores(d, results, runs[d]), DRILLS[d].higherIsBetter))),
  });
  // One weekly standard test per session keeps "vs Day One" and the weakest-skill extras fed.
  const plan = withStandardTest(drills, per((d) => lastStandardAt(d, results, runs[d])), now);
  return { profile, states, results, runs, dayOne, plan, resume };
}

const roundLabel = (p: PlannedDrill) => `${DRILLS[p.drillId].name}${p.mode === "standard" ? " — weekly standard test" : ""}`;

export default function TodayPage() {
  const { data, error } = useLoad(loadToday);
  const [active, setActive] = useState<Active | null>(null);
  /** The user chose a new session instead of picking up today's unfinished one. */
  const [startFresh, setStartFresh] = useState(false);
  const [startError, setStartError] = useState("");

  if (error) return <Page title="Today's training"><ErrorText>{error}</ErrorText></Page>;
  if (!data) return <Page title="Today's training"><Loading /></Page>;
  if (!batteryStatus(data.results, new Date()).baselineComplete) {
    return <Page title="Today's training"><p>Finish your baseline test first.</p><LinkButton href="/baseline">Go to baseline</LinkButton></Page>;
  }

  if (active) {
    return (
      <Page title="Today's training">
        <SessionRunner sessionId={active.sessionId} plan={active.plan} initialStates={data.states} runs={data.runs}
          dayOne={data.dayOne} startIndex={active.startIndex} alreadyDone={active.done} />
      </Page>
    );
  }

  if (data.resume && !startFresh) {
    const r = data.resume;
    return (
      <Page title="Today's training">
        <p>You have an unfinished session from today: {r.startIndex} of {r.plan.length} rounds done.</p>
        <ol className="list-decimal pl-6">
          {r.plan.map((p, i) => <li key={i} className={i < r.startIndex ? "text-gray-500 line-through" : ""}>{roundLabel(p)}</li>)}
        </ol>
        <Button onClick={() => setActive(r)}>Continue</Button>
        <Button variant="secondary" onClick={() => setStartFresh(true)}>Start a new session instead</Button>
        <LinkButton href="/home" variant="secondary">Back</LinkButton>
      </Page>
    );
  }

  const minutes = Math.round(data.plan.reduce((t, p) => t + DRILLS[p.drillId].estimatedSeconds, 0) / 60);
  return (
    <Page title="Today's training">
      <p>About {minutes} minutes ({data.profile.settings.sessionLength} session):</p>
      <ol className="list-decimal pl-6">
        {data.plan.map((p, i) => <li key={i}>{roundLabel(p)}</li>)}
      </ol>
      <ErrorText>{startError}</ErrorText>
      <Button onClick={async () => {
        try { setActive({ sessionId: await createSession(createClient(), data.plan), plan: data.plan, startIndex: 0, done: [] }); }
        catch (e) { setStartError((e as Error).message); }
      }}>Start</Button>
      <LinkButton href="/home" variant="secondary">Back</LinkButton>
    </Page>
  );
}
