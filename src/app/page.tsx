"use client";

import Link from "next/link";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadStats } from "@/lib/db/load";
import { getProfile } from "@/lib/db/queries";
import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import { batteryStatus } from "@/lib/engine/battery";
import { prefetchLoad, useLoad } from "@/lib/use-load";
import { loadToday } from "@/app/today/load-today";
import { WeeklyRecap } from "@/components/WeeklyRecap";
import { BrainStage, type SkillBox } from "@/components/home/BrainStage";
import { SiteHeader, loadHome } from "@/components/SiteHeader";
import { ErrorText } from "@/components/ui";

const SKILL_LABEL = { memory: "Memory", thinking: "Thinking", language: "Language", reaction: "Reaction", arithmetic: "Arithmetic" } as const;
const SKILL_ORDER = ["thinking", "reaction", "memory", "arithmetic", "language"] as const;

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

  // Load the main pages' data in the background, so they open straight away.
  useEffect(() => {
    if (!baselineComplete) return;
    prefetchLoad("today", loadToday);
    prefetchLoad("stats", () => loadStats(createClient()));
    prefetchLoad("profile", () => getProfile(createClient()));
  }, [baselineComplete]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-gray-900">
      <SiteHeader />

      <main className="relative min-h-0 flex-1">
        <BrainStage skills={SKILLS} />
        {status && !status.baselineComplete && (
          <Link
            href="/baseline"
            className="absolute left-1/2 top-2 -translate-x-1/2 rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm text-gray-700 shadow-sm hover:border-gray-400"
          >
            {status.baselineDone.length > 0 ? `Continue your baseline (${status.baselineDone.length} of 5) →` : "Start with your baseline test →"}
          </Link>
        )}
        {error && <div className="absolute inset-x-0 top-2 text-center"><ErrorText>{error}</ErrorText></div>}
      </main>

      {results && baselineComplete && <WeeklyRecap results={results} />}
    </div>
  );
}
