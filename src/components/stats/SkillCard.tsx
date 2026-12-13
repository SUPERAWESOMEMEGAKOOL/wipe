import { DRILLS, SKILL_LABEL } from "@/lib/drills/registry";
import type { DrillStats } from "@/lib/engine/stats";
import { formatChange, formatScore } from "@/components/drill/format";
import { CompareBars, LevelMeter, ProgressChart } from "@/components/stats/SkillGraphics";
import { Card, Label } from "@/components/ui";

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** One skill on the Stats page, as pictures: its line of standard tests, Day One vs now, and its level. */
export function SkillCard({ d }: { d: DrillStats }) {
  return (
    <Card className="gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <Label>{SKILL_LABEL[DRILLS[d.drillId].skill]}</Label>
          <h3 className="text-lg font-semibold tracking-tight">{DRILLS[d.drillId].name}</h3>
        </div>
        {d.change && (
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${d.change.value > 0 ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700"}`}>
            {formatChange(d.change)} vs Day One
          </span>
        )}
      </div>
      <ProgressChart drillId={d.drillId} values={d.chart} />
      <div className="grid gap-5 sm:grid-cols-2">
        <CompareBars drillId={d.drillId} rows={[
          { label: "Day One", value: d.dayOne?.score ?? null },
          { label: "Now", value: d.now, strong: true },
          { label: "Best test", value: d.bestStandard },
          ...(d.lastCheckpoint ? [{ label: `Checkpoint ${d.lastCheckpoint.number}`, value: d.lastCheckpoint.score }] : []),
        ]} />
        <LevelMeter drillId={d.drillId} level={d.level} />
      </div>
      {/* The same numbers as a table, for screen readers. */}
      <table className="sr-only">
        <caption>{DRILLS[d.drillId].name}</caption>
        <tbody>
          <tr><th>Day One</th><td>{d.dayOne ? `${formatScore(d.drillId, d.dayOne.score)} (${day(d.dayOne.takenAt)})` : "none"}</td></tr>
          <tr><th>Now</th><td>{d.now === null ? "no standard test yet" : formatScore(d.drillId, d.now)}</td></tr>
          <tr><th>Change</th><td>{d.change ? formatChange(d.change) : "none yet"}</td></tr>
          <tr><th>Best standard test</th><td>{d.bestStandard === null ? "none" : `${formatScore(d.drillId, d.bestStandard)}, ${d.standardCount} tests`}</td></tr>
          <tr><th>Training level</th><td>{d.level ?? "not set"}</td></tr>
        </tbody>
      </table>
    </Card>
  );
}
