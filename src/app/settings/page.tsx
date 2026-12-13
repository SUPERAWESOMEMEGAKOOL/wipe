"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getProfile, updateSettings } from "@/lib/db/queries";
import type { SessionLength } from "@/lib/db/types";
import { useLoad } from "@/lib/use-load";
import { ErrorText, LinkButton, Loading, Page } from "@/components/ui";

export default function SettingsPage() {
  const { data: profile, error } = useLoad(() => getProfile(createClient()), "profile");
  const [length, setLength] = useState<SessionLength | null>(null);
  const [recap, setRecap] = useState<boolean | null>(null);
  const [saveError, setSaveError] = useState("");

  if (error) return <Page title="Settings"><ErrorText>{error}</ErrorText></Page>;
  if (!profile) return <Page title="Settings"><Loading /></Page>;
  const current = length ?? profile.settings.sessionLength;
  const recapOn = recap ?? profile.settings.weeklyRecap;

  async function choose(l: SessionLength) {
    setLength(l);
    try { await updateSettings(createClient(), { sessionLength: l }); }
    catch (e) { setSaveError((e as Error).message); }
  }

  async function chooseRecap(on: boolean) {
    setRecap(on);
    try { await updateSettings(createClient(), { weeklyRecap: on }); }
    catch (e) { setSaveError((e as Error).message); }
  }

  return (
    <Page title="Settings">
      <fieldset className="flex flex-col gap-2">
        <legend className="font-semibold">Session length</legend>
        <label><input type="radio" name="len" checked={current === "short"} onChange={() => choose("short")} /> Short (about 6 minutes)</label>
        <label><input type="radio" name="len" checked={current === "normal"} onChange={() => choose("normal")} /> Normal (about 12 minutes)</label>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="font-semibold">Weekly look back</legend>
        <label>
          <input type="checkbox" checked={recapOn} onChange={(e) => chooseRecap(e.target.checked)} /> Once a week, show how you compare with Day One
        </label>
      </fieldset>
      <ErrorText>{saveError}</ErrorText>
      <LinkButton href="/home" variant="secondary">Back</LinkButton>
    </Page>
  );
}
