"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadStats } from "@/lib/db/load";
import { getProfile, updateSettings } from "@/lib/db/queries";
import type { TestResult } from "@/lib/db/types";
import { batteryStatus } from "@/lib/engine/battery";
import { buildStats } from "@/lib/engine/stats";
import { baselineFinishedAt, recapDue } from "@/lib/engine/weekly-recap";
import { useLoad } from "@/lib/use-load";
import { StatsSummary } from "@/components/stats/StatsSummary";
import { Button } from "@/components/ui";

const loadProfile = () => getProfile(createClient());
const loadAll = () => loadStats(createClient());

/**
 * The weekly look back: a short version of the Stats page that pops up on the home screen once a week
 * at a random moment (never during a drill). Closes with one tap or Esc; can be turned off in Settings.
 */
export function WeeklyRecap({ results }: { results: TestResult[] }) {
  const profile = useLoad(loadProfile, "profile");
  const history = useLoad(loadAll, "stats");
  const [closed, setClosed] = useState(false);
  const marked = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  // The time is read once, so the decision does not change while the screen is open.
  const [now] = useState(() => new Date());

  // Decide only on fresh data: the copy from the last visit may not know it was already shown.
  const ready = profile.fresh && history.fresh && profile.data && history.data;
  const baselineAt = baselineFinishedAt(results);
  const status = batteryStatus(results, now);
  const lastCheckpointAt = status.checkpointNumbers.length > 0 && status.lastBatteryAt ? new Date(status.lastBatteryAt) : null;
  const recap = ready && baselineAt && recapDue({
    baselineAt,
    now,
    lastShownAt: profile.data!.settings.recapShownAt ? new Date(profile.data!.settings.recapShownAt) : null,
    seed: profile.data!.id,
    enabled: profile.data!.settings.weeklyRecap,
    checkpointDue: status.checkpointDue,
    lastCheckpointAt,
  }) ? buildStats(history.data!.results, history.data!.runs, history.data!.states, now) : null;
  const open = Boolean(recap) && !closed;

  useEffect(() => {
    if (!open) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    // Counts as seen once it has appeared, so it does not come back this week (on any device).
    if (!marked.current) {
      marked.current = true;
      updateSettings(createClient(), { recapShownAt: now.toISOString() }).catch(() => {});
    }
  }, [open, now]);

  if (!recap || closed) return null;
  return (
    <dialog
      ref={dialog}
      onClose={() => setClosed(true)}
      // A tap outside the box closes it too.
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      aria-labelledby="recap-title"
      className="recap-in m-auto max-h-[calc(100%-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto rounded-lg bg-white p-0 text-gray-900 backdrop:bg-black/40"
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 id="recap-title" className="text-xl font-semibold">Your week vs Day One</h2>
        <StatsSummary stats={recap} />
        <Link href="/stats" className="underline">See all your stats</Link>
        <div className="flex items-center justify-between gap-3">
          <Link href="/settings" className="text-sm text-gray-600 underline">Turn off weekly look backs</Link>
          <Button autoFocus onClick={() => dialog.current?.close()}>Close</Button>
        </div>
      </div>
    </dialog>
  );
}
