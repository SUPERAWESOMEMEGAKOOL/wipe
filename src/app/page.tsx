"use client";

import Link from "next/link";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadStats } from "@/lib/db/load";
import { getProfile } from "@/lib/db/queries";
import { DRILL_ORDER, DRILLS, SKILL_LABEL, SKILL_ORDER } from "@/lib/drills/registry";
import { batteryStatus } from "@/lib/engine/battery";
import { prefetchLoad, useLoad } from "@/lib/use-load";
import { useToday } from "@/lib/use-today";
import { loadToday } from "@/app/today/load-today";
import { WeeklyRecap } from "@/components/WeeklyRecap";
import { BrainStage, type SkillBox } from "@/components/home/BrainStage";
import { Stars } from "@/components/home/Stars";
import { todayFill } from "@/lib/engine/today-fill";
import { SiteHeader, loadHome, menuItems } from "@/components/SiteHeader";
import { SideNav } from "@/components/home/SideNav";
import { TrainingSection } from "@/components/home/TrainingSection";
import { ErrorText } from "@/components/ui";

/** One box per skill, listing its drills (one each for now; more drills slot in here). */
const SKILLS: SkillBox[] = SKILL_ORDER.map((skill) => ({
  skill,
  label: SKILL_LABEL[skill],
  drills: DRILL_ORDER.filter((d) => DRILLS[d].skill === skill).map((d) => ({ id: d, name: DRILLS[d].name })),
}));

/** The front page, for everyone: the brain, the logo and the menu. */
export default function HomePage() {
  const { data, error, reload } = useLoad(loadHome, "home");
  // Moves on at midnight and reloads when the tab comes back, so a page left open never shows yesterday.
  const now = useToday(reload);
  const results = data?.results ?? null;
  const status = results ? batteryStatus(results, now) : null;
  const baselineComplete = status?.baselineComplete ?? false;
  // Each drill done today (a training round or a test) fills an equal share of the brain.
  const today = data?.signedIn
    ? todayFill([...data.runsToday, ...(results ?? []).map((r) => ({ drillId: r.drillId, at: r.takenAt }))], now)
    : null;

  // Load the main pages' data in the background, so they open straight away.
  useEffect(() => {
    if (!baselineComplete) return;
    prefetchLoad("today", loadToday);
    prefetchLoad("stats", () => loadStats(createClient()));
    prefetchLoad("profile", () => getProfile(createClient()));
  }, [baselineComplete]);

  return (
    <div className="text-gray-900">
      {/* The first screen: exactly one screen tall, as before. Training is below it. */}
      <div className="flex h-dvh flex-col overflow-hidden">
        <SiteHeader sideNav />

        {/* Wide screens: the menu down the left at the brain's height, the brain in the space to its right (so right of centre). */}
        <main className="relative flex min-h-0 flex-1">
          <Stars className="absolute inset-0 h-full w-full" />
          <SideNav
            items={menuItems(data)} signedIn={data ? data.signedIn : null}
            className="relative z-10 hidden shrink-0 justify-center md:flex md:w-72 md:pl-20 lg:w-96 lg:pl-32"
          />
          <div className="relative min-w-0 flex-1">
            <BrainStage skills={SKILLS} fill={today?.fraction ?? 0} done={today?.done ?? []} />
            {today && (
              <p className="pointer-events-none absolute inset-x-0 top-[57%] text-center text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500 md:top-auto md:bottom-[5%]">
                {today.done.length === DRILL_ORDER.length ? "Today · all done" : `Today · ${today.done.length} of ${DRILL_ORDER.length}`}
              </p>
            )}
            {status && !status.baselineComplete && (
              <Link
                href="/baseline"
                className="absolute left-1/2 top-2 -translate-x-1/2 rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm text-gray-700 shadow-sm hover:border-gray-400"
              >
                {status.baselineDone.length > 0 ? `Continue your baseline (${status.baselineDone.length} of ${DRILL_ORDER.length}) →` : "Start with your baseline test →"}
              </Link>
            )}
            {error && <div className="absolute inset-x-0 top-2 text-center"><ErrorText>{error}</ErrorText></div>}
          </div>
        </main>
      </div>

      <TrainingSection />

      {results && baselineComplete && <WeeklyRecap results={results} />}
    </div>
  );
}
