"use client";

import { LinkButton } from "@/components/ui";
import { ClockTask, FeatureTask, PictureTask, RuleOutTask } from "./ThinkingTasks";
import { TipSlider } from "./TipSlider";

const TIPS = [
  { title: "Read the rows", line: "Each puzzle hides a few rules. Follow one row at a time and look for what changes." },
  { title: "Then the columns", line: "Now look down each column. Some rules only show up going top to bottom." },
  { title: "Picture the answer first", line: "Work out what the missing tile looks like before you look at the options, then find it." },
  { title: "Rule out, then choose", line: "Stuck? Cross out every option that breaks a rule you found. The one left is your answer." },
  { title: "Mind the clock", line: "You get 30 seconds a puzzle. If nothing clicks by 20, rule out what you can and pick. A blank scores the same as a wrong answer." },
];

/** The thinking guide, on real MaRs-IB puzzles from the training pool. Nothing is saved. */
export function ThinkingGuide({ testHref }: { testHref: string }) {
  return (
    <TipSlider
      count={TIPS.length}
      renderStep={(i, markDone) => (
        <>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{TIPS[i].title}</h2>
          <p className="mb-3 mt-1.5 max-w-xl text-gray-600">{TIPS[i].line}</p>
          {i === 0 && <FeatureTask kind="row" onDone={markDone} />}
          {i === 1 && <FeatureTask kind="col" onDone={markDone} />}
          {i === 2 && <PictureTask onDone={markDone} />}
          {i === 3 && <RuleOutTask onDone={markDone} />}
          {i === 4 && <ClockTask onDone={markDone} />}
        </>
      )}
      end={<div className="mt-2"><LinkButton href={testHref}>Try it in a standard test</LinkButton></div>}
    />
  );
}
