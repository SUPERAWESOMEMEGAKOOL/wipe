"use client";

import { ARITHMETIC_TIPS } from "@/lib/training/arithmetic-guide";
import { LinkButton } from "@/components/ui";
import { ArithmeticTask } from "./ArithmeticTask";
import { TipSlider } from "./TipSlider";

/** The arithmetic guide: one method per tip, practised on problems worked out step by step. Nothing is saved. */
export function ArithmeticGuide({ testHref }: { testHref: string }) {
  return (
    <TipSlider
      count={ARITHMETIC_TIPS.length}
      renderStep={(i, markDone) => {
        const tip = ARITHMETIC_TIPS[i];
        return (
          <>
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{tip.title}</h2>
            <p className="mb-3 mt-1.5 max-w-xl text-gray-600">{tip.line}</p>
            <ArithmeticTask tip={tip} onDone={markDone} />
          </>
        );
      }}
      end={<div className="mt-2"><LinkButton href={testHref}>Try it in a standard test</LinkButton></div>}
    />
  );
}
