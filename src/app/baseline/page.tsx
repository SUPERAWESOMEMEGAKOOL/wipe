"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getTestResults } from "@/lib/db/queries";
import { ensureSkillStates } from "@/lib/db/setup";
import { batteryStatus, dayOneScores } from "@/lib/engine/battery";
import { useLoad } from "@/lib/use-load";
import { BatteryRunner } from "@/components/BatteryRunner";
import { ErrorText, LinkButton, Loading, Page } from "@/components/ui";

export default function BaselinePage() {
  const router = useRouter();
  const { data: results, error } = useLoad(() => getTestResults(createClient()));
  const [finishError, setFinishError] = useState("");

  if (error) return <Page title="Baseline test"><ErrorText>{error}</ErrorText></Page>;
  if (!results) return <Page title="Baseline test"><Loading /></Page>;

  const status = batteryStatus(results, new Date());
  if (status.baselineComplete) {
    return (
      <Page title="Baseline test">
        <p>Your Day One baseline is already saved. It never changes.</p>
        <LinkButton href="/profile">See your profile</LinkButton>
      </Page>
    );
  }

  return (
    <Page title="Baseline test">
      {status.baselineDone.length === 0 && (
        <p>
          One short test for each of the five skills, about 10 minutes in total. Before each test there is a practice
          try that does not count. You can take a break between skills. These results become your Day One.
        </p>
      )}
      <BatteryRunner
        kind="baseline"
        checkpointNumber={null}
        done={status.baselineDone}
        onComplete={async () => {
          try {
            const sb = createClient();
            await ensureSkillStates(sb, dayOneScores(await getTestResults(sb)));
            router.push("/profile");
          } catch (e) {
            setFinishError((e as Error).message);
          }
        }}
      />
      <ErrorText>{finishError}</ErrorText>
    </Page>
  );
}
