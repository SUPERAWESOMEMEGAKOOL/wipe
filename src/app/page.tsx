"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, LinkButton, Page } from "@/components/ui";

const SCREENS = [
  {
    title: "Wipe",
    body: "Short daily training for five skills: memory, thinking, language, reaction time and mental arithmetic. One screen, one task, an instant score.",
  },
  {
    title: "How it works",
    body: "First, a baseline test of about 10 minutes. That is your Day One. Then short daily sessions that adjust to you. Every 4 weeks, a checkpoint shows how you compare with Day One.",
  },
  {
    title: "The only person you compete with is you",
    body: "Wipe measures how you get better at Wipe's tests. It is not a medical product, and it does not claim to change how your brain works.",
  },
];

export default function IntroPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      if (data.user) router.replace("/home");
    });
  }, [router]);

  const screen = SCREENS[step];
  const last = step === SCREENS.length - 1;
  return (
    <Page title={screen.title}>
      <p>{screen.body}</p>
      <p className="text-sm text-gray-600">{step + 1} / {SCREENS.length}</p>
      <div className="flex gap-3">
        {step > 0 && <Button variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
        {!last && <Button onClick={() => setStep(step + 1)}>Next</Button>}
        {last && <LinkButton href="/signup">Create account</LinkButton>}
        {last && <LinkButton href="/login" variant="secondary">Log in</LinkButton>}
      </div>
    </Page>
  );
}
