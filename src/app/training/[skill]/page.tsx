import { notFound } from "next/navigation";
import { DRILL_ORDER, DRILLS, SKILL_LABEL } from "@/lib/drills/registry";
import { GUIDES, isSkill } from "@/lib/training/lessons";
import { Actions, Card, LinkButton, Page } from "@/components/ui";
import { TypingGuide } from "@/components/training/TypingGuide";
import { ArithmeticGuide } from "@/components/training/ArithmeticGuide";
import { MemoryGuide } from "@/components/training/MemoryGuide";
import { ThinkingGuide } from "@/components/training/ThinkingGuide";
import { ReactionGuide } from "@/components/training/ReactionGuide";
import { LanguageGuide } from "@/components/training/LanguageGuide";
import type { Skill } from "@/lib/drills/types";

/** Skills whose training is a visual, tip-by-tip guide; the others still show text. */
const VISUAL_GUIDES: Partial<Record<Skill, (props: { testHref: string }) => React.ReactNode>> = {
  typing: TypingGuide,
  arithmetic: ArithmeticGuide,
  memory: MemoryGuide,
  thinking: ThinkingGuide,
  reaction: ReactionGuide,
  language: LanguageGuide,
};

export function generateStaticParams() {
  return Object.keys(GUIDES).map((skill) => ({ skill }));
}

/** A skill's training page: short tips and guides, the same for everyone. Nothing is saved. */
export default async function TrainingPage({ params }: { params: Promise<{ skill: string }> }) {
  const { skill } = await params;
  if (!isSkill(skill)) notFound();
  const guide = GUIDES[skill];
  const drill = DRILL_ORDER.find((d) => DRILLS[d].skill === skill);

  // Visual guides: one tip at a time, each a short task. The other skills still use text.
  const Guide = VISUAL_GUIDES[skill];
  if (Guide) {
    const sources = [
      ...guide.lessons.flatMap((l) => (l.source ? [l.source] : [])),
      // The licence (CC BY-NC) asks for credit wherever the puzzles are shown.
      ...(skill === "thinking" ? ["Puzzles: MaRs-IB, Chierchia et al. (2019), CC BY-NC 3.0, https://osf.io/g96f4/"] : []),
    ];
    return (
      <Page label="Training" title={SKILL_LABEL[skill]} wide>
        <Guide testHref={`/drills/${drill}`} />
        <div className="flex items-start justify-between gap-4 text-sm text-gray-500">
          {sources.length > 0 ? (
            <details>
              <summary className="cursor-pointer">Sources</summary>
              <ul className="mt-2 list-disc pl-5">{sources.map((s) => <li key={s}>{s}</li>)}</ul>
            </details>
          ) : <span />}
          <LinkButton href="/#training" variant="secondary">Back</LinkButton>
        </div>
      </Page>
    );
  }

  return (
    <Page label="Training" title={SKILL_LABEL[skill]}>
      {guide.lessons.map((lesson) => (
        <Card key={lesson.title} className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold tracking-tight">{lesson.title}</h2>
          {lesson.body.map((p) => <p key={p} className="leading-relaxed text-gray-700">{p}</p>)}
          {lesson.example && (
            <div className="rounded-md bg-gray-50 px-4 py-3 font-mono text-sm text-gray-800">
              {lesson.example.map((line) => <p key={line}>{line}</p>)}
            </div>
          )}
          {lesson.source && <p className="text-xs text-gray-500">Source: {lesson.source}</p>}
        </Card>
      ))}
      <Actions>
        {drill && <LinkButton href={`/drills/${drill}`}>Try it in a standard test</LinkButton>}
        <LinkButton href="/#training" variant="secondary">Back</LinkButton>
      </Actions>
    </Page>
  );
}
