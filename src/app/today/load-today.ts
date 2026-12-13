import { createClient } from "@/lib/supabase/client";
import { completeSession, getOpenSession, getProfile, getSessionRuns, getSkillStates } from "@/lib/db/queries";
import { ensureSkillStates } from "@/lib/db/setup";
import { loadHistory } from "@/lib/db/load";
import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";
import { dayOneScores, lastStandardAt, standardScores } from "@/lib/engine/battery";
import { planSession, withStandardTest, type PlannedDrill } from "@/lib/engine/planner";
import { progressIndex } from "@/lib/engine/progress";
import { parsePlannedDrills, resumePoint } from "@/lib/engine/resume";
import { doneRound, type DoneRound } from "@/components/SessionRunner";

/** A session to run: a new one (startIndex 0) or today's unfinished one, picked up where it stopped. */
export type Active = { sessionId: string; plan: PlannedDrill[]; startIndex: number; done: DoneRound[] };

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Everything Today's training needs: the plan, the levels and any unfinished session from today. */
export async function loadToday() {
  const sb = createClient();
  const now = new Date();
  // Everything in parallel: each request is a round trip to the database.
  const [profile, { results, runs, standard }, open, loadedStates] = await Promise.all([
    getProfile(sb), loadHistory(sb), getOpenSession(sb, startOfDay(now)), getSkillStates(sb),
  ]);
  const dayOne = dayOneScores(results);
  // Creates any missing starting levels (e.g. the user left right after the last baseline test).
  const statesReady = ensureSkillStates(sb, dayOne, loadedStates);

  // Today's unfinished session (e.g. the page was refreshed): pick it up instead of starting a new one.
  let resume: Active | null = null;
  const [states, saved] = await Promise.all([statesReady, open ? getSessionRuns(sb, open.id) : Promise.resolve([])]);
  if (open) {
    const plan = parsePlannedDrills(open.plannedDrills);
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
    gains: per((d) => (dayOne[d] === null ? null : progressIndex(dayOne[d], standardScores(d, results, standard[d]), DRILLS[d].higherIsBetter))),
  });
  // One weekly standard test per session keeps the weakest-skill extras fed (Day One itself is only shown at checkpoints).
  const plan = withStandardTest(drills, per((d) => lastStandardAt(d, results, standard[d])), now);
  return { profile, states, results, runs, dayOne, plan, resume };
}
