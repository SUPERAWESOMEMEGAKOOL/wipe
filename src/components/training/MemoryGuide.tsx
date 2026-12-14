"use client";

import { GRID_TIPS, PALACE } from "@/lib/training/memory-guide";
import { LinkButton } from "@/components/ui";
import { MemoryGridTask } from "./MemoryGridTask";
import { MemoryPalace } from "./MemoryPalace";
import { TipSlider } from "./TipSlider";

const TIPS = [...GRID_TIPS.map((t) => ({ title: t.title, line: t.line })), { title: PALACE.title, line: PALACE.line }];

/** The memory guide: three tips on the Chain grid (shape, groups, numbers), then a memory palace. Nothing is saved. */
export function MemoryGuide({ testHref }: { testHref: string }) {
  return (
    <TipSlider
      count={TIPS.length}
      renderStep={(i, markDone) => (
        <>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{TIPS[i].title}</h2>
          <p className="mb-3 mt-1.5 max-w-xl text-gray-600">{TIPS[i].line}</p>
          {i < GRID_TIPS.length ? <MemoryGridTask tip={GRID_TIPS[i]} onDone={markDone} /> : <MemoryPalace onDone={markDone} />}
        </>
      )}
      end={<div className="mt-2"><LinkButton href={testHref}>Try it in a standard test</LinkButton></div>}
    />
  );
}
