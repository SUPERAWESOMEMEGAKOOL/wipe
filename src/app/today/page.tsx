"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createSession } from "@/lib/db/queries";
import { DRILLS } from "@/lib/drills/registry";
import { batteryStatus } from "@/lib/engine/battery";
import type { PlannedDrill } from "@/lib/engine/planner";
import { useLoad } from "@/lib/use-load";
import { SessionRunner } from "@/components/SessionRunner";
import { loadToday, type Active } from "./load-today";
import { Button, ErrorText, LinkButton, Loading, Page } from "@/components/ui";

const roundLabel = (p: PlannedDrill) => `${DRILLS[p.drillId].name}${p.mode === "standard" ? " — weekly standard test" : ""}`;

export default function TodayPage() {
  const { data, error, fresh } = useLoad(loadToday, "today");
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
        <Button disabled={!fresh} onClick={() => setActive(r)}>Continue</Button>
        <Button variant="secondary" disabled={!fresh} onClick={() => setStartFresh(true)}>Start a new session instead</Button>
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
      {/* Waits for fresh data: the plan shown at once may be from the last visit. */}
      <Button disabled={!fresh} onClick={async () => {
        try { setActive({ sessionId: await createSession(createClient(), data.plan), plan: data.plan, startIndex: 0, done: [] }); }
        catch (e) { setStartError((e as Error).message); }
      }}>Start</Button>
      <LinkButton href="/home" variant="secondary">Back</LinkButton>
    </Page>
  );
}
