"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getProfile, updateSettings } from "@/lib/db/queries";
import type { SessionLength } from "@/lib/db/types";
import { useLoad } from "@/lib/use-load";
import { Choice, ErrorText, Label, LinkButton, Loading, Page } from "@/components/ui";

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
      <fieldset className="flex flex-col gap-1 rounded-md border border-gray-200 bg-white p-4 shadow-sm">
        <legend className="float-left mb-2 w-full"><Label>Session length</Label></legend>
        <Choice type="radio" name="len" checked={current === "short"} onChange={() => choose("short")}>Short (about 6 minutes)</Choice>
        <Choice type="radio" name="len" checked={current === "normal"} onChange={() => choose("normal")}>Normal (about 12 minutes)</Choice>
      </fieldset>
      <fieldset className="flex flex-col gap-1 rounded-md border border-gray-200 bg-white p-4 shadow-sm">
        <legend className="float-left mb-2 w-full"><Label>Weekly look back</Label></legend>
        <Choice type="checkbox" checked={recapOn} onChange={(e) => chooseRecap(e.target.checked)}>Once a week, show how you compare with Day One</Choice>
      </fieldset>
      <ErrorText>{saveError}</ErrorText>
      <div><LinkButton href="/" variant="secondary">Back</LinkButton></div>
    </Page>
  );
}
