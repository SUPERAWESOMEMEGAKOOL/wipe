import Link from "next/link";
import { SKILL_LABEL, SKILL_ORDER } from "@/lib/drills/registry";
import { GUIDES } from "@/lib/training/lessons";

/** The front page's second screen: one box per skill, each opening that skill's training guide. */
export function TrainingSection() {
  return (
    <section id="training" aria-labelledby="training-title" className="min-h-dvh px-5 pb-20 pt-16 md:px-8 md:pt-24">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <h2 id="training-title" className="text-3xl font-semibold tracking-tight">Training</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {SKILL_ORDER.map((skill) => (
            <Link
              key={skill}
              href={`/training/${skill}`}
              className="flex flex-col gap-1.5 rounded-md border border-gray-200 bg-white p-4 shadow-sm transition-colors hover:border-gray-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400 md:p-5"
            >
              <span className="text-lg font-semibold tracking-tight">{SKILL_LABEL[skill]}</span>
              <span className="text-sm text-gray-600">{GUIDES[skill].teaser}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
