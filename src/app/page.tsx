"use client";

import Link from "next/link";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadStats } from "@/lib/db/load";
import { getProfile } from "@/lib/db/queries";
import { DRILL_ORDER, DRILLS, SKILL_LABEL } from "@/lib/drills/registry";
import { batteryStatus } from "@/lib/engine/battery";
import { prefetchLoad, useLoad } from "@/lib/use-load";
import { loadToday } from "@/app/today/load-today";
import { WeeklyRecap } from "@/components/WeeklyRecap";
import { BrainStage, type SkillBox } from "@/components/home/BrainStage";
import { K2 } from "@/components/home/K2";
import { Rain } from "@/components/home/Rain";
import { todayFill } from "@/lib/engine/today-fill";
import { SiteHeader, loadHome } from "@/components/SiteHeader";
import { ErrorText } from "@/components/ui";

const SKILL_ORDER = ["thinking", "reaction", "memory", "arithmetic", "language", "typing"] as const;

/** One box per skill, listing its drills (one each for now; more drills slot in here). */
const SKILLS: SkillBox[] = SKILL_ORDER.map((skill) => ({
  skill,
  label: SKILL_LABEL[skill],
  drills: DRILL_ORDER.filter((d) => DRILLS[d].skill === skill).map((d) => ({ id: d, name: DRILLS[d].name })),
}));

/** The front page, for everyone: the brain, the logo and the menu. */
export default function HomePage() {
  const { data, error } = useLoad(loadHome, "home");
  const results = data?.results ?? null;
  const status = results ? batteryStatus(results, new Date()) : null;
  const baselineComplete = status?.baselineComplete ?? false;
  // Each drill done today (a training round or a test) fills an equal share of the brain.
  const today = data?.signedIn
    ? todayFill([...data.runsToday, ...(results ?? []).map((r) => ({ drillId: r.drillId, at: r.takenAt }))], new Date())
    : null;

  // Load the main pages' data in the background, so they open straight away.
  useEffect(() => {
    if (!baselineComplete) return;
    prefetchLoad("today", loadToday);
    prefetchLoad("stats", () => loadStats(createClient()));
    prefetchLoad("profile", () => getProfile(createClient()));
  }, [baselineComplete]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden text-gray-900">
      <SiteHeader />

      <main className="relative min-h-0 flex-1">
        <K2 className="absolute bottom-0 left-1/2 h-[96%] w-auto -translate-x-1/2" />
        <Rain className="absolute inset-0 h-full w-full" />
        <BrainStage skills={SKILLS} fill={today?.fraction ?? 0} />
        {today && (
          <p className="pointer-events-none absolute inset-x-0 top-[57%] text-center text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500 md:top-auto md:bottom-[5%]">
            {today.done.length === DRILL_ORDER.length ? "Today · all done" : `Today · ${today.done.length} of ${DRILL_ORDER.length}`}
          </p>
        )}
        <a
          href="https://commons.wikimedia.org/wiki/File:K2_2006b.jpg"
          target="_blank" rel="noopener noreferrer"
          className="absolute bottom-1 right-2 text-[10px] text-gray-400 hover:text-gray-600"
        >
          K2 traced from a photo by Svy123, CC BY 3.0
        </a>
        {status && !status.baselineComplete && (
          <Link
            href="/baseline"
            className="absolute left-1/2 top-2 -translate-x-1/2 rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm text-gray-700 shadow-sm hover:border-gray-400"
          >
            {status.baselineDone.length > 0 ? `Continue your baseline (${status.baselineDone.length} of ${DRILL_ORDER.length}) →` : "Start with your baseline test →"}
          </Link>
        )}
        {error && <div className="absolute inset-x-0 top-2 text-center"><ErrorText>{error}</ErrorText></div>}
      </main>

      {results && baselineComplete && <WeeklyRecap results={results} />}
    </div>
  );
}
