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
import { WeeklyRecap } from "@/components/WeeklyRecap";
import { BrainStage, type SkillBox } from "@/components/home/BrainStage";
import { SiteMenu, type MenuItem } from "@/components/home/SiteMenu";
import { ErrorText } from "@/components/ui";

const SKILL_LABEL = { memory: "Memory", thinking: "Thinking", language: "Language", reaction: "Reaction", arithmetic: "Arithmetic" } as const;
const SKILL_ORDER = ["thinking", "reaction", "memory", "arithmetic", "language"] as const;

/** One box per skill, listing its drills (one each for now; more drills slot in here). */
const SKILLS: SkillBox[] = SKILL_ORDER.map((skill) => ({
  skill,
  label: SKILL_LABEL[skill],
  drills: DRILL_ORDER.filter((d) => DRILLS[d].skill === skill).map((d) => ({ id: d, name: DRILLS[d].name })),
}));

/** Signed in (from the stored session, no network request) and, if so, the test results. */
async function loadHome() {
  const sb = createClient();
  const { data } = await sb.auth.getSession();
  if (!data.session) return { signedIn: false as const, results: null };
  return { signedIn: true as const, results: await getTestResults(sb) };
}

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

  const items: MenuItem[] = data && !data.signedIn ? [
    { href: "/login", label: "Log in" },
    { href: "/signup", label: "Create account" },
    { href: "/welcome", label: "About Wipe" },
  ] : [
    ...(status && !status.baselineComplete ? [{ href: "/baseline", label: "Baseline test", note: "to do" }] : []),
    { href: "/today", label: "Today's training" },
    ...(status?.checkpointDue ? [{ href: "/checkpoint", label: "Checkpoint", note: status.activeCheckpoint ? "in progress" : "ready" }] : []),
    { href: "/stats", label: "Statistics" },
    { href: "/settings", label: "Settings" },
  ];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-gray-900">
      <header className="relative z-10 flex items-center justify-between px-5 py-4 md:px-8 md:py-6">
        <Link href="/" className="text-xl font-semibold tracking-tight">Wipe</Link>
        <SiteMenu items={items} signedIn={data ? data.signedIn : null} />
      </header>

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
