import type { SupabaseClient } from "@supabase/supabase-js";
import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";
import { levelFromBaseline } from "@/lib/engine/levels";
import { getSkillStates, upsertSkillState } from "./queries";

/** After the baseline: give every drill a starting training level (if it has none yet). */
export async function ensureSkillStates(sb: SupabaseClient, dayOne: Record<DrillId, number | null>): Promise<void> {
  const states = await getSkillStates(sb);
  for (const d of DRILL_ORDER) {
    if (states[d] || dayOne[d] === null) continue;
    await upsertSkillState(sb, { drillId: d, currentLevel: levelFromBaseline(d, dayOne[d]), personalBest: {}, lastPlayedAt: null });
  }
}
