"use client";

import { REACTION_TIPS } from "@/lib/training/reaction-guide";
import { LinkButton } from "@/components/ui";
import { FirstTriesTask, GuessTask, ReadyTask } from "./ReactionTasks";
import { TipSlider } from "./TipSlider";

/** The reaction guide: small Snap-style tries in a box. The times show only here; nothing is saved. */
export function ReactionGuide({ testHref }: { testHref: string }) {
  return (
    <TipSlider
      count={REACTION_TIPS.length}
      renderStep={(i, markDone) => (
        <>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{REACTION_TIPS[i].title}</h2>
          <p className="mb-3 mt-1.5 max-w-xl text-gray-600">{REACTION_TIPS[i].line}</p>
          {i === 0 && <ReadyTask onDone={markDone} />}
          {i === 1 && <GuessTask onDone={markDone} />}
          {i === 2 && <FirstTriesTask onDone={markDone} />}
        </>
      )}
      end={<div className="mt-2"><LinkButton href={testHref}>Try it in a standard test</LinkButton></div>}
    />
  );
}
