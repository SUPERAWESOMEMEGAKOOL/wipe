import type { SupabaseClient } from "@supabase/supabase-js";
import type { DrillId } from "@/lib/drills/types";
import { missingSkillStates } from "@/lib/engine/missing-skill-states";
import type { SkillState } from "@/lib/engine/skill-state";
import { getSkillStates, upsertSkillState } from "./queries";

/**
 * After the baseline: give every drill a starting training level from Day One, if it has none yet.
 * Safe to call many times. Returns the full set of states.
 */
export async function ensureSkillStates(
  sb: SupabaseClient,
  dayOne: Record<DrillId, number | null>,
  /** The states, if already loaded (load them alongside other data to save a round trip). */
  loaded?: Record<DrillId, SkillState | null>,
): Promise<Record<DrillId, SkillState | null>> {
  const states = { ...(loaded ?? await getSkillStates(sb)) };
  for (const s of missingSkillStates(states, dayOne)) {
    await upsertSkillState(sb, s);
    states[s.drillId] = s;
  }
  return states;
}
