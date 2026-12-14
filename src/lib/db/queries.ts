import type { SupabaseClient } from "@supabase/supabase-js";
import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId, DrillResult } from "@/lib/drills/types";
import type { SkillState } from "@/lib/engine/skill-state";
import { drillResultToRow, isUniqueViolation, rowToDrillResult, rowToTestResult, skillStateToRow } from "./mappers";
import type { DrillRunRow, Profile, SaveOutcome, Settings, TestResult, TestResultRow } from "./types";

const isDrillId = (v: unknown): v is DrillId => typeof v === "string" && (DRILL_ORDER as string[]).includes(v);

/** All database access goes through this file. RLS limits every query to the signed-in user. */

function fail(what: string, error: { message: string; code?: string }): never {
  // A drill the database does not know yet (e.g. Typing before migration 0003 is applied).
  if (error.code === "23514" && error.message.includes("drill_id_check")) {
    throw new Error(`Could not ${what}: the database needs an update. Run supabase/migrations/0003_typing_drill.sql in Supabase → SQL Editor.`);
  }
  throw new Error(`Could not ${what}: ${error.message}`);
}

export async function getUserId(sb: SupabaseClient): Promise<string | null> {
  const { data } = await sb.auth.getUser();
  return data.user?.id ?? null;
}

export async function getProfile(sb: SupabaseClient): Promise<Profile> {
  const { data, error } = await sb.from("profiles").select("id, created_at, settings").single();
  if (error) fail("load your profile", error);
  const s = data.settings ?? {};
  return {
    id: data.id,
    createdAt: data.created_at,
    settings: {
      sessionLength: s.sessionLength ?? "normal",
      weeklyRecap: s.weeklyRecap ?? true,
      recapShownAt: typeof s.recapShownAt === "string" ? s.recapShownAt : null,
      practiced: Array.isArray(s.practiced) ? s.practiced.filter(isDrillId) : [],
    },
  };
}

/** Changes some settings and keeps the rest (including any this version of the app does not know). */
export async function updateSettings(sb: SupabaseClient, patch: Partial<Settings>): Promise<void> {
  const { data, error } = await sb.from("profiles").select("id, settings").single();
  if (error) fail("load your settings", error);
  const { error: saveError } = await sb.from("profiles").update({ settings: { ...(data.settings ?? {}), ...patch } }).eq("id", data.id);
  if (saveError) fail("save your settings", saveError);
}

/**
 * The profile picture (a small JPEG as a data URL), or null. It is kept in the profile's settings,
 * apart from the Settings type, so only the pages that show it load it.
 */
export async function getAvatar(sb: SupabaseClient): Promise<string | null> {
  const { data, error } = await sb.from("profiles").select("avatar:settings->avatar").single();
  if (error) fail("load your picture", error);
  const v = (data as { avatar?: unknown }).avatar;
  return typeof v === "string" && v.startsWith("data:image/") ? v : null;
}

/** Saves the profile picture (a data URL), or removes it (null). */
export async function setAvatar(sb: SupabaseClient, avatar: string | null): Promise<void> {
  const { data, error } = await sb.from("profiles").select("id, settings").single();
  if (error) fail("save your picture", error);
  const { avatar: _old, ...rest } = data.settings ?? {};
  void _old;
  const settings = avatar ? { ...rest, avatar } : rest;
  const { error: saveError } = await sb.from("profiles").update({ settings }).eq("id", data.id);
  if (saveError) fail("save your picture", saveError);
}

/** Notes that this test's practice try is done, so it is not offered again (on every device). */
export async function markPracticed(sb: SupabaseClient, drillId: DrillId): Promise<void> {
  const { data, error } = await sb.from("profiles").select("id, settings").single();
  if (error) fail("save your practice", error);
  const settings = data.settings ?? {};
  const practiced: unknown[] = Array.isArray(settings.practiced) ? settings.practiced : [];
  if (practiced.includes(drillId)) return;
  const { error: saveError } = await sb.from("profiles").update({ settings: { ...settings, practiced: [...practiced, drillId] } }).eq("id", data.id);
  if (saveError) fail("save your practice", saveError);
}

export async function getTestResults(sb: SupabaseClient): Promise<TestResult[]> {
  const { data, error } = await sb
    .from("test_results")
    .select("kind, checkpoint_number, drill_id, raw_score, details, taken_at")
    .order("taken_at");
  if (error) fail("load your test results", error);
  return (data as TestResultRow[]).map(rowToTestResult);
}

/** Saves a baseline/checkpoint result. Saving the same one twice returns "already-saved". */
export async function saveTestResult(
  sb: SupabaseClient,
  r: { kind: "baseline" | "checkpoint"; checkpointNumber: number | null; drillId: DrillId; rawScore: number; details: unknown },
): Promise<SaveOutcome> {
  const { error } = await sb.from("test_results").insert({
    kind: r.kind,
    checkpoint_number: r.checkpointNumber,
    drill_id: r.drillId,
    raw_score: r.rawScore,
    details: r.details,
  });
  if (isUniqueViolation(error)) return "already-saved";
  if (error) fail("save your result", error);
  return "saved";
}

/**
 * Saves a run and the drill's new level together, in one database transaction (the record_drill_run
 * function, migration 0002): both are saved, or neither is. The run is saved under the id the app gave
 * it, so a retry is safe: if the first try did reach the database, the retry returns "already-saved"
 * and the run is not saved twice.
 */
export async function recordDrillRun(
  sb: SupabaseClient, r: DrillResult, sessionId: string | null, id: string, state: SkillState,
): Promise<SaveOutcome> {
  const { data, error } = await sb.rpc("record_drill_run", {
    run: { id, ...drillResultToRow(r, sessionId) },
    state: skillStateToRow(state),
  });
  // PostgREST's code for "no such function": the database has not been updated yet.
  if (error?.code === "PGRST202") {
    throw new Error("Could not save this run: the database needs an update. Run supabase/migrations/0002_record_drill_run.sql in Supabase → SQL Editor.");
  }
  if (error) fail("save this run", error);
  return data === "already-saved" ? "already-saved" : "saved";
}

const RUN_COLUMNS = "session_id, drill_id, mode, level_start, level_end, score, accuracy, median_rt_ms, at_standard_settings, ended_early, started_at, duration_ms";
/** Supabase returns at most 1000 rows per request by default, so long lists are read in pages. */
const PAGE_SIZE = 1000;

/**
 * Every run at standard settings, per drill, oldest first: all of them, not just recent ones, so
 * "now", "best standard test" and the planner stay right however much someone has played.
 * There are few of these (about one per drill a week), so this stays small.
 */
export async function getStandardRuns(sb: SupabaseClient): Promise<Record<DrillId, DrillResult[]>> {
  const out = Object.fromEntries(DRILL_ORDER.map((d) => [d, [] as DrillResult[]])) as Record<DrillId, DrillResult[]>;
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await sb
      .from("drill_runs")
      .select(RUN_COLUMNS)
      .eq("at_standard_settings", true)
      .order("started_at")
      .order("id") // a fixed order, so no run is skipped or repeated between pages
      .range(from, from + PAGE_SIZE - 1);
    if (error) fail("load your standard tests", error);
    const rows = data as Omit<DrillRunRow, "trials">[];
    for (const row of rows) out[row.drill_id]?.push(rowToDrillResult({ ...row, trials: [] }));
    if (rows.length < PAGE_SIZE) return out;
  }
}

/** How many runs (of any drill and mode) started at or after `since`, counted in the database. */
export async function countRunsSince(sb: SupabaseClient, since: Date): Promise<number> {
  const { count, error } = await sb.from("drill_runs").select("id", { count: "exact", head: true }).gte("started_at", since.toISOString());
  if (error) fail("count your rounds", error);
  return count ?? 0;
}

/** Which drill each run since `since` was, and when it started (for the home brain's fill). */
export async function getRunDrillsSince(sb: SupabaseClient, since: Date): Promise<{ drillId: string; at: string }[]> {
  const { data, error } = await sb.from("drill_runs").select("drill_id, started_at").gte("started_at", since.toISOString());
  if (error) fail("load today's rounds", error);
  return (data ?? []).map((r) => ({ drillId: r.drill_id as string, at: r.started_at as string }));
}

/** Most recent runs of one drill, oldest first. */
export async function getDrillRuns(sb: SupabaseClient, drillId: DrillId, limit = 50): Promise<DrillResult[]> {
  const { data, error } = await sb
    .from("drill_runs")
    .select(RUN_COLUMNS)
    .eq("drill_id", drillId)
    .order("started_at", { ascending: false })
    .limit(limit);
  if (error) fail("load your history", error);
  // Trial details are only written (for tuning the engine later), never shown, so they are not downloaded here.
  return (data as Omit<DrillRunRow, "trials">[]).map((row) => rowToDrillResult({ ...row, trials: [] })).reverse();
}

