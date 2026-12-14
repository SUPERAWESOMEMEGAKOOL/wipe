"use client";

import { TYPING_STEPS } from "@/lib/training/typing-guide";
import { LinkButton } from "@/components/ui";
import { GuidedTypingTask } from "./GuidedTypingTask";
import { TipSlider } from "./TipSlider";

/** The typing guide: one tip at a time, each a short task to type before moving on. Nothing is saved. */
export function TypingGuide({ testHref }: { testHref: string }) {
  return (
    <TipSlider
      count={TYPING_STEPS.length}
      renderStep={(i, markDone) => {
        const step = TYPING_STEPS[i];
        return (
          <>
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{step.title}</h2>
            <p className="mb-4 mt-1.5 max-w-xl text-gray-600">{step.line}</p>
            <GuidedTypingTask step={step} onDone={markDone} />
          </>
        );
      }}
      end={<div className="mt-2"><LinkButton href={testHref}>Try it in a standard test</LinkButton></div>}
    />
  );
}
