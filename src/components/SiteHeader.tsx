"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getAvatar, getRunDrillsSince, getTestResults } from "@/lib/db/queries";
import type { TestResult } from "@/lib/db/types";
import { batteryStatus } from "@/lib/engine/battery";
import { startOfToday } from "@/lib/engine/today-fill";
import { getDay } from "@/lib/db/day";
import type { DayState } from "@/lib/engine/day";
import { useLoad } from "@/lib/use-load";
import { displayName } from "@/lib/display-name";
import { SiteMenu, type MenuItem } from "@/components/home/SiteMenu";

/** Signed in (from the stored session, no network request) and, if so, the test results and today's rounds. */
export interface HomeData {
  signedIn: boolean;
  /** The name shown in the menu (the one the user set, or their email before the @). */
  name: string | null;
  /** The profile picture (data URL), or null. */
  avatar: string | null;
  results: TestResult[] | null;
  /** Today's training rounds (drill and start time); tests are in `results`. */
  runsToday: { drillId: string; at: string }[];
  /** Today's score so far (null when signed out). */
  day: DayState | null;
}

export async function loadHome(): Promise<HomeData> {
  const sb = createClient();
  const { data } = await sb.auth.getSession();
  if (!data.session) return { signedIn: false, name: null, avatar: null, results: null, runsToday: [], day: null };
  const today = startOfToday(new Date());
  const [results, runsToday, day, avatar] = await Promise.all([
    getTestResults(sb),
    getRunDrillsSince(sb, today),
    getDay(sb, today),
    // The picture is a nice-to-have: if it fails to load, the page still works without it.
    getAvatar(sb).catch(() => null),
  ]);
  return { signedIn: true, name: displayName(data.session.user), avatar, results, runsToday, day };
}

/** The menu's links: what a signed-out visitor can do, or the signed-in pages (with what is waiting). */
export function menuItems(data: Pick<HomeData, "signedIn" | "name" | "avatar" | "results"> | null): MenuItem[] {
  if (data && !data.signedIn) {
    return [
      { href: "/login", label: "Log in" },
      { href: "/signup", label: "Create account" },
      { href: "/welcome", label: "About Wipe" },
    ];
  }
  const status = data?.results ? batteryStatus(data.results, new Date()) : null;
  return [
    // The user's name first, in place of "Today's training": a heading, not a link, for now.
    ...(data?.name ? [{ label: data.name, image: data.avatar }] : []),
    ...(status && !status.baselineComplete ? [{ href: "/baseline", label: "Baseline test", note: "to do" }] : []),
    ...(status?.checkpointDue ? [{ href: "/checkpoint", label: "Checkpoint", note: status.activeCheckpoint ? "in progress" : "ready" }] : []),
    { href: "/stats", label: "Statistics" },
    { href: "/#training", label: "Training" },
    { href: "/settings", label: "Settings" },
  ];
}

/**
 * The logo (top left, back to the front page) and the menu (top right), on every page.
 * `sideNav`: the page lists the menu down its left side on wide screens (the front page), so the
 * three-line button is only for narrow screens there.
 */
export function SiteHeader({ sideNav = false }: { sideNav?: boolean }) {
  // Same key as the front page, so it is loaded once and shared.
  const { data } = useLoad(loadHome, "home");
  return (
    <header className="relative z-10 flex shrink-0 items-center justify-between px-5 py-4 md:px-8 md:py-6">
      <Link href="/" className="rounded text-xl font-semibold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400">
        Wipe
      </Link>
      <SiteMenu items={menuItems(data)} signedIn={data ? data.signedIn : null} className={sideNav ? "md:hidden" : ""} />
    </header>
  );
}
