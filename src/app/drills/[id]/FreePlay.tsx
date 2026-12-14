"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getDrillRuns, getTestResults } from "@/lib/db/queries";
import { ensureDaySession, getDay, lockDay } from "@/lib/db/day";
import { newRunId, recordRun } from "@/lib/db/record-run";
import { DRILLS, SKILL_LABEL } from "@/lib/drills/registry";
import { formatScore } from "@/components/drill/format";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import { batteryStatus } from "@/lib/engine/battery";
import { type dayScore, pointsFor } from "@/lib/engine/daily-score";
import { countsToday, revealAfter } from "@/lib/engine/day";
import { startOfToday } from "@/lib/engine/today-fill";
import { forgetLoad, useLoad } from "@/lib/use-load";
import { useToday } from "@/lib/use-today";
import { friendlyError, withRetry } from "@/lib/retry";
import { DRILL_COMPONENTS } from "@/components/drills";
import { DayReveal } from "@/components/DayReveal";
import { ResultsScreen } from "@/components/drill/ResultsScreen";
import { Sparkline } from "@/components/drill/Sparkline";
import { Button, Card, ErrorText, Label, LinkButton, Loading, Muted, Page } from "@/components/ui";

type Reveal = { score: ReturnType<typeof dayScore>; previousTotal: number | null; final: boolean; sessionId: string };

/**
 * A skill's page: today's test (the standard test). The first test of each skill each day counts toward
 * today's score; from the third skill on, the score is shown over the whole screen.
 */
export function FreePlay({ drillId }: { drillId: DrillId }) {
  const def = DRILLS[drillId];
  const router = useRouter();
  const { data, error, reload, fresh } = useLoad(async () => {
    const sb = createClient();
    const [runs, results, day] = await Promise.all([getDrillRuns(sb, drillId), getTestResults(sb), getDay(sb, startOfToday(new Date()))]);
    return { runs, baselineComplete: batteryStatus(results, new Date()).baselineComplete, day };
  }, `drill:${drillId}`);
  // Moves on at midnight and reloads when the tab comes back, so "Counts toward today's score" stays right.
  useToday(reload);
  const [playing, setPlaying] = useState<number | null>(null);
  /**
   * The data from before the last test. Until the reload brings newer data, another test can't start:
   * it would be judged against an out-of-date day (and could count twice).
   */
  const [staleData, setStaleData] = useState<unknown>(null);
  const [last, setLast] = useState<{ result: DrillResult; history: number[]; counted: boolean } | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [lock, setLock] = useState({ busy: false, error: "" });
  const [saveError, setSaveError] = useState("");
  /** A finished test that could not be saved yet, kept (with the day session it made, if any) so the user can retry. */
  const [unsaved, setUnsaved] = useState<{ result: DrillResult; runId: string; sessionId: string | null } | null>(null);
  const [saving, setSaving] = useState(false);

  if (error) return <Page title={def.name}><ErrorText>{error}</ErrorText></Page>;
  if (!data) return <Page title={def.name}><Loading /></Page>;
  if (!data.baselineComplete) {
    return <Page title={def.name}><p>Finish your baseline test first. It becomes your Day One.</p><LinkButton href="/baseline">Go to baseline</LinkButton></Page>;
  }

  /**
   * Saves a finished test. Whether it counts toward today, and which day it joins, is decided from the
   * database now, not from when the page loaded: the page may have been open since yesterday, or today's
   * score may have been locked in another tab or on another device.
   */
  async function save(result: DrillResult, runId: string, knownSession: string | null) {
    if (!data) return;
    setSaving(true);
    setSaveError("");
    let sessionId = knownSession;
    try {
      // A dropped connection is retried by itself (every step is safe to repeat: the run keeps its id,
      // and today's state is read again, so a day session made by a try whose answer was lost is found).
      const { day, counts, recorded } = await withRetry(async () => {
        const sb = createClient();
        const day = await getDay(sb, startOfToday(new Date()));
        // A retry keeps the session it made, but only if that is still today's.
        if (sessionId !== day.sessionId) sessionId = day.sessionId;
        const counts = countsToday(day, drillId);
        if (counts && !sessionId) sessionId = await ensureDaySession(sb, day);
        const recorded = await recordRun(sb, result, counts ? sessionId : null, data.runs, runId);
        return { day, counts, recorded };
      });
      setUnsaved(null);
      setLast({ result, history: recorded.history, counted: counts });
      const shown = counts && sessionId ? revealAfter(day, drillId, result.score) : null;
      if (shown && sessionId) setReveal({ ...shown, sessionId });
      // Today's score changed: the front page and this page load it again.
      forgetLoad("home");
      setStaleData(data);
      reload();
    } catch (e) {
      setUnsaved({ result, runId, sessionId });
      setSaveError(friendlyError(e));
    }
    setSaving(false);
  }

  function onFinish(result: DrillResult) {
    // Unmount the drill before saving, so it cannot finish a second time.
    setPlaying(null);
    return save(result, newRunId(), null);
  }

  async function useScore() {
    if (!reveal) return;
    setLock({ busy: true, error: "" });
    try {
      await withRetry(() => lockDay(createClient(), reveal.sessionId));
      // Done with this skill: back to the front page, which loads the locked score.
      forgetLoad("home");
      router.push("/");
    } catch (e) {
      setLock({ busy: false, error: friendlyError(e) });
    }
  }

  if (saving) return <Page><p>Saving…</p></Page>;

  if (unsaved) {
    return (
      <Page title={def.name}>
        <ErrorText>{saveError}</ErrorText>
        <p>Your result ({formatScore(drillId, unsaved.result.score)}) is kept here until it is saved.</p>
        <div className="flex gap-3">
          <Button onClick={() => save(unsaved.result, unsaved.runId, unsaved.sessionId)}>Try saving again</Button>
          <Button variant="secondary" onClick={() => { setUnsaved(null); setSaveError(""); }}>Discard this result</Button>
        </div>
      </Page>
    );
  }

  if (playing !== null) {
    const Drill = DRILL_COMPONENTS[drillId];
    return <Page><Drill key={playing} mode="standard" level={def.table.standardLevel} onFinish={onFinish} /></Page>;
  }

  const stale = data === staleData || !fresh;
  if (last) {
    const points = pointsFor(drillId, last.result.score);
    return (
      <Page>
        <ResultsScreen
          result={last.result} history={last.history}
          label={last.counted ? "today's test" : "practice"}
          note={last.counted
            ? <p className="text-lg font-semibold tabular-nums">{points.toLocaleString("en-US")} <span className="font-normal text-gray-500">/ 1,000 points</span></p>
            : <Muted>Practice: it doesn&apos;t change today&apos;s score.</Muted>}
          busy={stale}
          onAgain={() => { setLast(null); setPlaying(Date.now()); }}
          onNext={() => router.push("/")} nextLabel="Home"
        />
        {reveal && (
          <DayReveal
            score={reveal.score} previousTotal={reveal.previousTotal} final={reveal.final}
            busy={lock.busy} error={lock.error} onUse={useScore} onMore={() => router.push("/")}
          />
        )}
      </Page>
    );
  }

  if (stale && data === staleData) return <Page title={def.name}><Loading /></Page>;
  const counts = countsToday(data.day, drillId);
  const todays = data.day.runs.find((r) => r.drillId === drillId);
  const standard = data.runs.filter((r) => r.mode === "standard").map((r) => r.score);
  return (
    <Page title={def.name} label={SKILL_LABEL[def.skill]}>
      <ErrorText>{saveError}</ErrorText>
      {todays && (
        <Card>
          <Label>Today</Label>
          <p className="text-3xl font-semibold tabular-nums tracking-tight">
            {pointsFor(drillId, todays.score).toLocaleString("en-US")} <span className="text-base font-normal text-gray-500">/ 1,000 points</span>
          </p>
        </Card>
      )}
      <div className="flex flex-wrap gap-3">
        {/* Wait for fresh data: whether this test counts depends on today's score. */}
        <Button disabled={!fresh} onClick={() => setPlaying(Date.now())}>Today&apos;s test</Button>
      </div>
      <Muted>
        {counts ? "Counts toward today's score."
          : data.day.locked ? "Practice: today's score is set."
            : "Practice: today's score already has this skill."}
      </Muted>
      {standard.length > 1 && <Card><Label>Your tests</Label><span className="text-gray-400"><Sparkline values={standard} /></span></Card>}
      <div><LinkButton href="/" variant="secondary">Back</LinkButton></div>
    </Page>
  );
}
