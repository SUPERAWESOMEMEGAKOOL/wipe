"use client";

import { LANGUAGE_TIPS } from "@/lib/training/language-guide";
import { LinkButton } from "@/components/ui";
import { ClusterTask, RootsTask, ShortTask, TreeTask } from "./LanguageTasks";
import { TipSlider } from "./TipSlider";

/** The language guide: Word Burst-style tasks with words that send themselves. Never the letter P; nothing is saved. */
export function LanguageGuide({ testHref }: { testHref: string }) {
  return (
    <TipSlider
      count={LANGUAGE_TIPS.length}
      renderStep={(i, markDone) => (
        <>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{LANGUAGE_TIPS[i].title}</h2>
          <p className="mb-3 mt-1.5 max-w-xl text-gray-600">{LANGUAGE_TIPS[i].line}</p>
          {i === 0 && <TreeTask onDone={markDone} />}
          {i === 1 && <ClusterTask onDone={markDone} />}
          {i === 2 && <RootsTask onDone={markDone} />}
          {i === 3 && <ShortTask onDone={markDone} />}
        </>
      )}
      end={<div className="mt-2"><LinkButton href={testHref}>Try it in a standard test</LinkButton></div>}
    />
  );
}
