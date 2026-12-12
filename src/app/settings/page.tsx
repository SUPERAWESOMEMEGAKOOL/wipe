"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getProfile, updateSessionLength } from "@/lib/db/queries";
import type { SessionLength } from "@/lib/db/types";
import { useLoad } from "@/lib/use-load";
import { ErrorText, LinkButton, Loading, Page } from "@/components/ui";

export default function SettingsPage() {
  const { data: profile, error } = useLoad(() => getProfile(createClient()));
  const [length, setLength] = useState<SessionLength | null>(null);
  const [saveError, setSaveError] = useState("");

  if (error) return <Page title="Settings"><ErrorText>{error}</ErrorText></Page>;
  if (!profile) return <Page title="Settings"><Loading /></Page>;
  const current = length ?? profile.settings.sessionLength;

  async function choose(l: SessionLength) {
    setLength(l);
    try { await updateSessionLength(createClient(), l); }
    catch (e) { setSaveError((e as Error).message); }
  }

  return (
    <Page title="Settings">
      <fieldset className="flex flex-col gap-2">
        <legend className="font-semibold">Session length</legend>
        <label><input type="radio" name="len" checked={current === "short"} onChange={() => choose("short")} /> Short (about 6 minutes)</label>
        <label><input type="radio" name="len" checked={current === "normal"} onChange={() => choose("normal")} /> Normal (about 12 minutes)</label>
      </fieldset>
      <ErrorText>{saveError}</ErrorText>
      <LinkButton href="/home" variant="secondary">Back</LinkButton>
    </Page>
  );
}
